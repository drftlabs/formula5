import { NextResponse } from "next/server";
import { pics } from "@/lib/img";
import Razorpay from "razorpay";
import { serviceClient, sessionClient } from "@/lib/supabase/server";
import { getSettings } from "@/lib/data";
import { priceOrder, shippingCfg, checkDiscount, availablePlans, PLANS } from "@/lib/pricing";
import { assess, ipHash, saveRisk } from "@/lib/riskData";
import { comboSavings, validCombo } from "@/lib/combos";
import { markPaid } from "@/lib/orders";
import { waEnabled, cleanPhone } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";
const clean = (v, n = 200) => String(v ?? "").trim().slice(0, n);

// Step 1 of checkout: re-price the bag from the DATABASE (never trust browser prices), save the order,
// then create a Razorpay order for what must be paid NOW (full amount for online, 10% for COD).
export async function POST(req) {
  const sb = serviceClient();
  if (!sb) return NextResponse.json({ error: "The store backend isn't connected yet." }, { status: 503 });
  let body; try { body = await req.json(); } catch { return NextResponse.json({ error: "Bad request" }, { status: 400 }); }
  const c = body.customer || {}, a = body.address || {};
  const customer = { name: clean(c.name, 120), email: clean(c.email).toLowerCase(), phone: clean(c.phone, 15).replace(/[^\d+]/g, "") };
  const address = { line1: clean(a.line1), line2: clean(a.line2), area: clean(a.area, 80), city: clean(a.city, 80), state: clean(a.state, 60), pin: clean(a.pin, 6) };
  if (!customer.name || (customer.email && !/^\S+@\S+\.\S+$/.test(customer.email)) || customer.phone.replace(/\D/g, "").length < 10) return NextResponse.json({ error: "Please enter your name and a 10-digit phone number. If you add an email, it must be valid." }, { status: 400 });
  if (!address.line1 || !address.city || !address.state || !/^\d{6}$/.test(address.pin)) return NextResponse.json({ error: "Please complete your delivery address (6-digit pin code)." }, { status: 400 });
  const req_items = Array.isArray(body.items) ? body.items.slice(0, 30) : [];
  if (!req_items.length) return NextResponse.json({ error: "Your bag is empty." }, { status: 400 });

  const s = await getSettings(), cfg = shippingCfg(s);
  const onlineReady = !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
  const plan = PLANS.includes(body.plan) ? body.plan : body.method === "cod" ? "full" : "online";
  const method = plan === "online" ? "online" : "cod";
  if (method === "cod" && !cfg.codEnabled) return NextResponse.json({ error: "Cash on delivery isn't available right now." }, { status: 400 });
  if (!availablePlans(cfg, { onlineReady }).includes(plan)) return NextResponse.json({ error: plan === "online" ? "Online payments are not configured yet." : "That payment option isn't available right now." }, { status: plan === "online" ? 503 : 400 });
  // Idempotency: the same key always returns the same order, so a double click can never create two.
  const idem = clean(body.idem, 64).replace(/[^A-Za-z0-9_-]/g, "") || null;
  if (idem) {
    const { data: ex } = await sb.from("orders").select("*").eq("idem_key", idem).maybeSingle();
    if (ex) {
      if (ex.status !== "pending_payment") return NextResponse.json({ cod: true, orderNumber: ex.order_number, due: ex.amount_due || 0, total: ex.total });
      if (ex.razorpay_order_id) return NextResponse.json({ orderId: ex.id, orderNumber: ex.order_number, rzpOrderId: ex.razorpay_order_id, amount: (ex.total - (ex.amount_due || 0)) * 100, due: ex.amount_due || 0, total: ex.total, method: ex.payment_method, key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID, prefill: customer });
    }
  }

  const ids = [...new Set(req_items.map((i) => i.id))];
  let { data: prods, error: pe } = await sb.from("products").select("id,slug,name,price,packs,images,sizes,active,colors,bundle_type,bundle_items").in("id", ids);
  if (pe) ({ data: prods } = await sb.from("products").select("id,slug,name,price,packs,images,sizes,active,colors").in("id", ids)); // migration 18 not run yet
  const byId = Object.fromEntries((prods || []).map((p) => [p.id, p]));
  const { data: cl } = await sb.from("colors").select("slug,name");
  const cname = Object.fromEntries((cl || []).map((c) => [c.slug, c.name]));
  // kits and combos: stock is the stock of each product inside
  const innerSlugs = [...new Set((prods || []).flatMap((p) => (p.bundle_type && Array.isArray(p.bundle_items) ? p.bundle_items.map((b) => b.slug) : [])))];
  const { data: innerRows } = innerSlugs.length ? await sb.from("products").select("slug,name,sizes,active").in("slug", innerSlugs) : { data: [] };
  const inner = Object.fromEntries((innerRows || []).map((r) => [r.slug, r]));
  const items = [];
  for (const it of req_items) {
    const p = byId[it.id]; const qty = Math.max(1, Math.min(10, parseInt(it.qty) || 1)); const size = String(it.size);
    if (!p || !p.active) return NextResponse.json({ error: "An item in your bag is no longer available." }, { status: 409 });
    if (p.bundle_type && Array.isArray(p.bundle_items) && p.bundle_items.length) {
      const bad = p.bundle_items.find((b) => !inner[b.slug] || inner[b.slug].active === false || (Number(inner[b.slug].sizes?.["1"]) || 0) < qty);
      if (bad) return NextResponse.json({ error: `${p.name} is sold out right now (${bad.name} has run out).` }, { status: 409 });
    } else if ((Number(p.sizes?.[size]) || 0) < qty) return NextResponse.json({ error: `${p.name} (Pack ${size}) is out of stock or has fewer left than you asked for.` }, { status: 409 });
    const col = p.colors?.includes(it.color) ? it.color : p.colors?.[0] || "";
    const pk = Array.isArray(p.packs) ? p.packs.find((x) => String(x.n) === size) : null;
    items.push({ id: p.id, name: p.name, size, qty, price: pk ? Number(pk.price) : Number(p.price), image: pics(p.images)[0] || "", color: cname[col] || col, slug: p.slug, combo: /^[a-z0-9-]+(\|[a-z0-9-]+){1,2}$/.test(String(it.combo || "")) ? String(it.combo) : "" });
  }
  const subtotal = items.reduce((t, i) => t + i.price * i.qty, 0);
  let comboOff = 0;
  if (items.some((i) => i.combo)) { // only real recommended combos earn the saving
    const { data: cat } = await sb.from("products").select("id,slug,name,price,packs,sizes,active,category,concerns").eq("active", true);
    comboOff = comboSavings(items, (key) => validCombo(key, cat || []));
  }

  let rule = null, code = clean(body.code, 30).toUpperCase().replace(/[^A-Z0-9_-]/g, "");
  if (code) {
    const { data: d } = await sb.from("discounts").select("*").eq("code", code).maybeSingle();
    const chk = checkDiscount(d, subtotal);
    if (!chk.ok) return NextResponse.json({ error: chk.error }, { status: 400 });
    rule = chk.rule;
  }
  // COD risk rules decide whether a small online token is needed (only on "pay everything on delivery"). Never blocks checkout.
  const risk = method === "cod" ? await assess(sb, { total: priceOrder({ subtotal, plan, cfg, discount: rule, comboOff }).total, plan, phone: customer.phone, pin: address.pin }) : { flags: [], mark: false, token: 0 };
  const price = priceOrder({ subtotal, plan, cfg, discount: rule, comboOff, token: risk.token });
  // If what the browser showed no longer matches, stop and send the new figures (409).
  const ex = body.expect;
  if (ex && (Number(ex.total) !== price.total || Number(ex.payNow) !== price.payNow)) {
    return NextResponse.json({ error: "The total changed. Please check the new amount and confirm again.", changed: true, quote: { plan, total: price.total, payNow: price.payNow, due: price.due, discount: price.discount, shipping: price.shipping, codCharge: price.codCharge, token: price.token } }, { status: 409 });
  }
  // Cash on delivery with nothing paid now must be confirmed on WhatsApp first (when that is switched on)
  const needWA = waEnabled() && plan === "full" && price.payNow === 0;
  if (needWA) {
    const { data: o } = await sb.from("wa_otps").select("verified_until").eq("phone", cleanPhone(customer.phone)).maybeSingle();
    if (!o?.verified_until || new Date(o.verified_until) < new Date()) return NextResponse.json({ error: "Please confirm your number on WhatsApp first." }, { status: 403 });
  }


  let userId = null;
  try { const ses = sessionClient(); const { data: { user } } = await ses.auth.getUser(); userId = user?.id || null; } catch {}

  const base = { user_id: userId, email: customer.email, phone: customer.phone, name: customer.name, shipping_address: address, items, subtotal, shipping: price.shipping + price.codCharge, total: price.total, status: "pending_payment" };
  const extra = { payment_method: method, amount_due: price.due, discount: price.discount, discount_code: price.couponDiscount ? (rule?.code || "COMBO") : null, pay_plan: plan, idem_key: idem };
  let { data: order, error } = await sb.from("orders").insert({ ...base, ...extra }).select().single();
  if (error?.code === "23505" && idem) { // a double click raced us: hand back the order that won
    const { data: w } = await sb.from("orders").select("*").eq("idem_key", idem).maybeSingle();
    if (w) return NextResponse.json({ error: "Your order is already being placed. Please wait a moment.", duplicate: true }, { status: 409 });
  }
  if (error?.code === "42703" && method === "online" && !price.discount) ({ data: order, error } = await sb.from("orders").insert(base).select().single()); // migration_2 not run yet
  if (error) return NextResponse.json({ error: error.code === "42703" ? "Store setup is incomplete (run migration_2.sql in Supabase)." : "Could not create your order. Please try again." }, { status: 500 });

  await saveRisk(sb, order.id, risk, ipHash(req));
  if (needWA) await sb.from("wa_otps").update({ verified_until: null }).eq("phone", cleanPhone(customer.phone));
  // COD with 0% upfront: no online payment at all
  if (price.payNow === 0) {
    const r = await markPaid(order.id, "COD");
    if (r.error) return NextResponse.json({ error: r.error }, { status: 500 });
    return NextResponse.json({ cod: true, orderNumber: order.order_number, due: price.due, total: price.total });
  }
  try {
    const rzp = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
    const ro = await rzp.orders.create({ amount: price.payNow * 100, currency: "INR", receipt: order.order_number, notes: { order_id: order.id, method, plan } });
    await sb.from("orders").update({ razorpay_order_id: ro.id }).eq("id", order.id);
    return NextResponse.json({ orderId: order.id, orderNumber: order.order_number, rzpOrderId: ro.id, amount: price.payNow * 100, due: price.due, total: price.total, method, key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID, prefill: customer });
  } catch (e) {
    console.error("[razorpay create]", e);
    return NextResponse.json({ error: "Payment gateway error. Please try again." }, { status: 502 });
  }
}
