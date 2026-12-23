"use client";
import Eyes from "./Eyes";
import { opt } from "@/lib/img";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useShop } from "./ShopProvider";
import { packName, inr, STATES, etaRange } from "@/lib/format";
import { track } from "@/lib/track";
import { ping, ids } from "@/lib/analytics";
import { priceOrder, availablePlans } from "@/lib/pricing";
import { tokenMessage } from "@/lib/risk";
import { lookupPin } from "@/lib/pin";
import { Arrow } from "./Media";

function loadRzp() {
  return new Promise((res, rej) => {
    if (window.Razorpay) return res();
    const s = document.createElement("script"); s.src = "https://checkout.razorpay.com/v1/checkout.js"; s.onload = res; s.onerror = () => rej(new Error("Could not load the payment window. Check your connection.")); document.body.appendChild(s);
  });
}
const EMPTY = { name: "", email: "", phone: "", pin: "", area: "", line1: "", line2: "", city: "", state: "" };

export default function CheckoutForm({ modal = false, onClose }) {
  const { items, subtotal, comboOff, shipping: cfg, clear, setQty, remove, email: loginEmail, ready } = useShop();
  const router = useRouter();
  const [f, setF] = useState(EMPTY), [areas, setAreas] = useState([]), [pinMsg, setPinMsg] = useState("");
  const ONLINE = !!process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID; // online payments appear once Razorpay keys are added
  const plans = useMemo(() => availablePlans(cfg, { onlineReady: ONLINE }), [cfg, ONLINE]);
  const [plan, setPlan] = useState("online"), [code, setCode] = useState(""), [rule, setRule] = useState(null), [codeMsg, setCodeMsg] = useState(null);
  const [busy, setBusy] = useState(false), [err, setErr] = useState(""), [touched, setTouched] = useState({}), [token, setToken] = useState(0), [sug, setSug] = useState([]), [geoBusy, setGeoBusy] = useState(false), [showCS, setShowCS] = useState(false);
  const idem = useRef("");
  // keep the customer's choice; only move it if that option is no longer offered (never snap back to the first one)
  useEffect(() => { if (plans.length && !plans.includes(plan)) setPlan(plans[0]); }, [plans]); // eslint-disable-line
  const part = plans.includes("p2") ? "p2" : plans.includes("p1") ? "p1" : null;
  const subs = [part, plans.includes("full") ? "full" : null].filter(Boolean);
  const method = plan === "online" ? "online" : "cod";
  // WhatsApp confirmation: only for cash on delivery with nothing paid upfront (0% advance), and only once WhatsApp is connected.
  const WA_ON = !!process.env.NEXT_PUBLIC_WA_CONFIRM;
  const [wa, setWa] = useState({ open: false, token: "", code: "", msg: "", wait: 0, checking: false, phone: "" }), verifiedPhone = useRef("");
  useEffect(() => { if (wa.wait <= 0) return; const t = setTimeout(() => setWa((x) => ({ ...x, wait: x.wait - 1 })), 1000); return () => clearTimeout(t); }, [wa.wait]);
  const lastPin = useRef(""), [eta, setEta] = useState("");
  useEffect(() => { setEta(etaRange(cfg.etaMin || 3, cfg.etaMax || 4)); }, [cfg.etaMin, cfg.etaMax]);

  // remember details on this device so the next order is one tap
  useEffect(() => { try { const s = JSON.parse(localStorage.getItem("tk_co") || "null"); if (s) { setF((x) => ({ ...x, ...s })); lastPin.current = s.pin || ""; } } catch {} }, []);
  useEffect(() => { try { localStorage.setItem("tk_co", JSON.stringify(f)); } catch {} }, [f]);
  useEffect(() => { if (loginEmail && !f.email) setF((x) => ({ ...x, email: loginEmail })); }, [loginEmail]); // eslint-disable-line
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  // pin code -> city, state, area (autofill; always editable)
  useEffect(() => {
    if (f.pin.length !== 6 || f.pin === lastPin.current) { if (f.pin.length < 6) { setPinMsg(""); setAreas([]); } return; }
    lastPin.current = f.pin; setPinMsg("Looking up pin code…");
    lookupPin(f.pin).then((r) => {
      if (!r) { setPinMsg("Couldn't auto-fill this pin code. Please enter city and state."); setAreas([]); setShowCS(true); return; }
      setAreas(r.areas); setPinMsg(`✓ ${r.city}${r.state ? ", " + r.state : ""}`);
      setF((x) => ({ ...x, city: r.city || x.city, state: r.state || x.state, area: r.areas.includes(x.area) ? x.area : r.areas[0] || "" }));
    });
  }, [f.pin]);
  useEffect(() => { if (f.pin.length === 6 && areas.length === 0) lookupPin(f.pin).then((r) => r && setAreas(r.areas)); }, []); // eslint-disable-line

  const contactOk = f.name.trim().length > 1 && /^\S+@\S+\.\S+$/.test(f.email) && f.phone.replace(/\D/g, "").length >= 10;
  const addrOk = /^\d{6}$/.test(f.pin) && f.line1.trim().length > 3 && f.city.trim() && f.state;
  const base = useMemo(() => priceOrder({ subtotal, plan, cfg, discount: rule, comboOff }), [subtotal, comboOff, plan, cfg, rule]);
  const price = useMemo(() => priceOrder({ subtotal, plan, cfg, discount: rule, comboOff, token }), [subtotal, comboOff, plan, cfg, rule, token]);
  const quoteFor = (pl) => priceOrder({ subtotal, plan: pl, cfg, discount: rule, comboOff });
  // a small online token may be asked on "pay everything on delivery"; the server decides and tells us only the amount
  useEffect(() => {
    setToken(0);
    if (plan !== "full" || f.phone.replace(/\D/g, "").length < 10 || !/^\d{6}$/.test(f.pin)) return;
    let live = true; const t = setTimeout(() => {
      fetch("/api/checkout/quote", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ plan, total: base.total, phone: f.phone, pin: f.pin }) }).then((r) => r.json()).then((d) => live && setToken(Math.max(0, Number(d.token) || 0))).catch(() => {});
    }, 500);
    return () => { live = false; clearTimeout(t); };
  }, [plan, base.total, f.phone, f.pin]);

  // address suggestions (Google Places, called from our server) while typing the area
  useEffect(() => {
    const q = f.area.trim(); if (q.length < 3 || f.pin.length !== 6) { setSug([]); return; }
    let live = true; const t = setTimeout(() => { fetch(`/api/geo/places?q=${encodeURIComponent(q)}&pin=${f.pin}`).then((r) => r.json()).then((d) => live && setSug(d.items || [])).catch(() => {}); }, 300);
    return () => { live = false; clearTimeout(t); };
  }, [f.area, f.pin]);
  function useMyLocation() {
    if (!navigator.geolocation) return; setGeoBusy(true);
    navigator.geolocation.getCurrentPosition(async (pos) => {
      try { const d = await fetch("/api/geo/locate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lat: pos.coords.latitude, lng: pos.coords.longitude }) }).then((r) => r.json());
        if (d.pin || d.line1 || d.area) setF((x) => ({ ...x, line1: d.line1 || x.line1, area: d.area || x.area, pin: d.pin || x.pin, city: d.city || x.city, state: STATES.includes(d.state) ? d.state : x.state })); } catch {}
      setGeoBusy(false);
    }, () => setGeoBusy(false), { timeout: 8000 });
  }
  // validate each field when it loses focus
  const bad = (k) => { const v = String(f[k] || "").trim(); return k === "name" ? v.length < 2 && "Please enter your name." : k === "email" ? !/^\S+@\S+\.\S+$/.test(v) && "Please enter a valid email." : k === "phone" ? v.replace(/\D/g, "").length < 10 && "Please enter a 10-digit phone number." : k === "line1" ? v.length < 4 && "Please enter your house or flat and street." : k === "pin" ? !/^\d{6}$/.test(v) && "Please enter a 6-digit PIN code." : false; };
  const blur = (k) => () => setTouched((t) => ({ ...t, [k]: true }));
  const msg = (k) => (touched[k] && bad(k) ? <p className="hint bad" role="alert">{bad(k)}</p> : null);

  async function applyCode() {
    setCodeMsg(null); if (!code.trim()) return;
    const r = await fetch("/api/checkout/discount", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, subtotal }) }).then((x) => x.json()).catch(() => ({ ok: false, error: "Couldn't check the code. Try again." }));
    if (r.ok) { setRule(r.rule); setCodeMsg({ ok: true, t: `${r.rule.code} applied` }); } else { setRule(null); setCodeMsg({ ok: false, t: r.error }); }
  }

  const fired = useRef(false);
  useEffect(() => { if (ready && items.length && !fired.current) { fired.current = true; track("InitiateCheckout", { content_ids: items.map((i) => i.id), num_items: items.reduce((t, i) => t + i.qty, 0), value: subtotal, currency: "INR", items: items.map((i) => ({ item_id: String(i.id), item_name: i.name, price: i.price, quantity: i.qty })) }); } }, [ready, items.length]); // eslint-disable-line

  const sentCo = useRef(false);
  useEffect(() => { if (ready && items.length && !sentCo.current) { sentCo.current = true; ping({ t: "checkout", path: "/checkout" }); } }, [ready, items.length]); // eslint-disable-line
  // once a valid email is typed, remember the bag so we can follow up if they leave (abandoned cart)
  useEffect(() => {
    if (!ready || !items.length || !/^\S+@\S+\.\S+$/.test(f.email)) return;
    const t = setTimeout(() => { try { fetch("/api/cart/capture", { method: "POST", keepalive: true, headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ sid: ids().sid, email: f.email, name: f.name, phone: f.phone, city: f.city, state: f.state, pin: f.pin, items: items.map((i) => ({ id: i.id, name: i.name, size: i.size, qty: i.qty, price: i.price, image: i.image, color: i.colorName || i.color })) }) }).catch(() => {}); } catch {} }, 1500);
    return () => clearTimeout(t);
  }, [ready, items, f.email, f.name, f.phone, f.pin]); // eslint-disable-line

  if (ready && !items.length) return <div className="center"><Eyes mood="down" width={110} /><h1 className="page-title">Your bag is looking at you. It is empty.</h1><Link className="btn" href="/#problems" onClick={onClose}>Find my fix</Link></div>;

  const digits = (v) => String(v || "").replace(/\D/g, "").slice(-10);
  const needWA = WA_ON && plan === "full" && token === 0;
  async function sendWA() {
    setWa((x) => ({ ...x, open: true, msg: "", code: "", wait: 30, phone: digits(f.phone) }));
    const r = await fetch("/api/whatsapp/send", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ phone: digits(f.phone) }) }).then((x) => x.json()).catch(() => ({ error: "Couldn't send the code. Check your connection." }));
    if (r.error) setWa((x) => ({ ...x, msg: r.error, wait: r.wait || 0 }));
  }
  async function checkWA(code) {
    setWa((x) => ({ ...x, checking: true, msg: "" }));
    const r = await fetch("/api/whatsapp/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ phone: digits(f.phone), code }) }).then((x) => x.json()).catch(() => ({ error: "Couldn't verify. Try again." }));
    if (r.ok) { verifiedPhone.current = digits(f.phone); setWa((x) => ({ ...x, open: false, checking: false })); place(); }
    else setWa((x) => ({ ...x, checking: false, code: "", msg: r.error || "That code isn't right." }));
  }
  const sig = () => JSON.stringify([items.map((i) => [i.id, i.size, i.qty, i.color || ""]), plan, rule?.code || "", f.phone, f.pin, f.line1]);
  const idemKey = () => { const k = sig(); if (idem.current?.sig !== k) idem.current = { sig: k, id: (crypto.randomUUID ? crypto.randomUUID() : "i" + Date.now() + Math.random().toString(36).slice(2)).replace(/[^A-Za-z0-9-]/g, "") }; return idem.current.id; };
  function pay(e) {
    e.preventDefault(); setErr(""); setTouched({ name: 1, email: 1, phone: 1, line1: 1, pin: 1 });
    if (!contactOk) return setErr("Please check your name, email and 10-digit phone number.");
    if (!addrOk) return setErr("Please complete your delivery address.");
    if (needWA && verifiedPhone.current !== digits(f.phone)) return sendWA();
    place();
  }
  async function place() {
    setBusy(true); track("AddPaymentInfo", { value: price.total, currency: "INR", items: items.map((i) => ({ item_id: String(i.id), item_name: i.name, price: i.price, quantity: i.qty })) });
    const done = (num, due, total) => {
      try { sessionStorage.setItem("tk_last", JSON.stringify({ o: num, total, due, method, plan, name: f.name, addr: [f.line1, f.line2, f.area, f.city, f.state, f.pin].filter(Boolean).join(", "), items: items.map((i) => ({ id: i.id, n: i.name, s: i.size, c: i.colorName || "", q: i.qty, p: i.price, img: i.image })) })); } catch {}
      clear(); onClose?.(); router.push(`/checkout/success?o=${encodeURIComponent(num)}${due ? `&due=${due}` : ""}${total ? `&v=${total}` : ""}&m=${method}`); };
    try {
      const r = await fetch("/api/checkout/create", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        items: items.map((i) => ({ id: i.id, size: i.size, qty: i.qty, color: i.color || "", combo: i.combo || "" })), plan, code: rule?.code || "", idem: idemKey(),
        expect: { total: price.total, payNow: price.payNow }, customer: { name: f.name, email: f.email, phone: f.phone }, wa: needWA,
        address: { line1: f.line1, line2: f.line2, area: f.area, city: f.city, state: f.state, pin: f.pin } }) });
      const d = await r.json();
      if (r.status === 409 && d.changed) { // the server's figures differ from what was shown: show the new ones and ask again
        const q = d.quote || {}; setToken(plan === "full" ? Math.max(0, Number(q.token) || 0) : 0);
        setErr(`${d.error} New total: ${inr(q.total)}${q.payNow ? `, pay now ${inr(q.payNow)}` : ""}.`); setBusy(false); return;
      }
      if (!r.ok) throw new Error(d.error || "Could not start payment");
      if (d.cod) return done(d.orderNumber, d.due, d.total);
      await loadRzp();
      const rz = new window.Razorpay({
        key: d.key, amount: d.amount, currency: "INR", name: "OOMPH", description: d.method === "cod" ? `Order ${d.orderNumber}: ${inr(d.amount / 100)} paid now (COD)` : `Order ${d.orderNumber}`, order_id: d.rzpOrderId,
        prefill: { name: d.prefill.name, email: d.prefill.email, contact: d.prefill.phone }, theme: { color: "#FF6A2C" },
        modal: { ondismiss: () => { setBusy(false); setErr("Payment was not completed. Your bag is saved, so you can try again."); } },
        handler: async (resp) => {
          const v = await fetch("/api/checkout/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ order_id: d.orderId, ...resp }) });
          const vd = await v.json();
          if (!v.ok) { setBusy(false); setErr((vd.error || "Verification failed") + " If money was deducted, it will be confirmed automatically or refunded. Contact us with order " + d.orderNumber + "."); return; }
          done(vd.orderNumber, d.due, d.total);
        },
      });
      rz.on("payment.failed", (x) => { setBusy(false); setErr(x.error?.description || "Payment failed. Please try again."); });
      rz.open();
    } catch (x) { setErr(x.message); setBusy(false); }
  }

  const planInfo = {
    online: { t: "Pay online", d: ONLINE ? "UPI, cards, netbanking, wallets. Opens the secure Razorpay window." : "UPI, cards, netbanking and wallets. Available soon." },
    p1: { t: `Cash on delivery, pay ${cfg.plans?.p1?.pct}% now`, d: "Pay a small part now. The rest in cash on delivery." },
    p2: { t: `Cash on delivery, pay ${cfg.plans?.p2?.pct}% now`, d: "Pay a small part now. The rest in cash on delivery." },
    full: { t: "Pay everything on delivery", d: "Pay in cash when it arrives. We confirm your number on WhatsApp first." },
  };
  const chip = (pl) => { const q = quoteFor(pl); return pl === "online" ? (q.planSaving > 0 ? `Save ${inr(q.planSaving)}` : q.shipping === 0 ? "Free shipping" : "") : pl === "full" ? `${inr(cfg.codFee)} COD charge` : [q.planSaving > 0 ? `Save ${inr(q.planSaving)}` : "", q.shipping === 0 ? "Free delivery" : "", q.codCharge === 0 ? "No COD charge" : ""].filter(Boolean).join(" · "); };
  const label = busy ? (method === "cod" ? "Confirming your order…" : "Opening payment…") : plan === "online" ? <>Pay {inr(price.payNow)} <Arrow /></> : price.payNow > 0 ? <>Pay {inr(price.payNow)} now &amp; confirm COD <Arrow /></> : needWA ? <>Confirm on WhatsApp <Arrow /></> : <>Confirm order <Arrow /></>;

  const trust = (
          <ul className="om-tm" aria-label="Our promises">
      <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.500 7-10V6l-7-3Z" /><path d="m9 12 2.200 2.200L15 10" /></svg><span><b>Secure payment</b>Encrypted, through Razorpay</span></li>
      <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.700M3 4v5h5" /></svg><span><b>7-day returns</b>Not right? Send it back</span></li>
      <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7" /><circle cx="7" cy="18" r="1.600" /><circle cx="17" cy="18" r="1.600" /></svg><span><b>{eta ? `Arrives ${eta}` : "Tracked delivery"}</b>{cfg.min > 0 ? `Free shipping above ${inr(cfg.min)}` : "Tracked to your door"}</span></li>
    </ul>
  );
  return (
    <form className={"co2" + (modal ? " in-modal" : "")} onSubmit={pay} noValidate>
      <section className="co-step">
        <div className="form">
          <div className="field"><label htmlFor="name">Full name</label><input id="name" required autoComplete="name" value={f.name} onChange={set("name")} onBlur={blur("name")} aria-invalid={!!(touched.name && bad("name"))} />{msg("name")}</div>
          <div className="field"><label htmlFor="email">Email</label><input id="email" type="email" required autoComplete="email" inputMode="email" value={f.email} onChange={set("email")} onBlur={blur("email")} aria-invalid={!!(touched.email && bad("email"))} />{msg("email")}</div>
          <div className="field"><label htmlFor="phone">Phone</label><input id="phone" type="tel" required inputMode="tel" autoComplete="tel" value={f.phone} onChange={set("phone")} onBlur={blur("phone")} aria-invalid={!!(touched.phone && bad("phone"))} />{msg("phone")}</div>
        </div>
      </section>

      <section className="co-step">
        <div className="form">
          <div className="field"><label htmlFor="l1">House / flat, street</label>
            <div className="co-loc"><input id="l1" required autoComplete="address-line1" value={f.line1} onChange={set("line1")} onBlur={blur("line1")} aria-invalid={!!(touched.line1 && bad("line1"))} /><button type="button" className="co-here" onClick={useMyLocation} disabled={geoBusy}>{geoBusy ? "Finding you…" : "Use my location"}</button></div>{msg("line1")}</div>
          <div className="field"><label htmlFor="l2">Landmark (optional)</label><input id="l2" autoComplete="off" value={f.line2} onChange={set("line2")} /></div>
          <div className="field co-area"><label htmlFor="area">Area</label>
            <input id="area" autoComplete="address-level3" role="combobox" aria-expanded={sug.length > 0} aria-controls="area-list" value={f.area} onChange={(e) => { setShowCS(true); set("area")(e); }} onBlur={() => setTimeout(() => setShowCS(false), 150)} list={areas.length > 1 && !sug.length ? "area-opts" : undefined} />
            {areas.length > 1 && <datalist id="area-opts">{areas.map((a) => <option key={a} value={a} />)}</datalist>}
            {sug.length > 0 && <ul id="area-list" className="co-sug" role="listbox">{sug.map((x) => <li key={x} role="option"><button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { setF((v) => ({ ...v, area: x.split(",")[0] })); setSug([]); setShowCS(false); }}>{x}</button></li>)}</ul>}</div>
          <div className="field"><label htmlFor="pin">PIN code</label><input id="pin" required inputMode="numeric" autoComplete="postal-code" maxLength={6} placeholder="6 digits" value={f.pin} onChange={(e) => setF((x) => ({ ...x, pin: e.target.value.replace(/\D/g, "").slice(0, 6) }))} onBlur={blur("pin")} aria-invalid={!!(touched.pin && bad("pin"))} />{pinMsg && <p className={"hint" + (pinMsg.startsWith("✓") ? " ok" : "")}>{pinMsg}</p>}{msg("pin")}</div>
          {/* City and state are filled from the PIN and stay hidden; they only show if the PIN could not be looked up. */}
          {f.pin.length === 6 && (!f.city || !f.state) && <div className="row">
            <div className="field"><label htmlFor="city">City</label><input id="city" required autoComplete="address-level2" value={f.city} onChange={set("city")} /></div>
            <div className="field"><label htmlFor="state">State</label><select id="state" required autoComplete="address-level1" value={f.state} onChange={set("state")}><option value="">Select state</option>{STATES.map((x) => <option key={x}>{x}</option>)}</select></div>
          </div>}
        </div>
      </section>

      {!addrOk ? <><p className="co-wait"><span aria-hidden="true">⬆</span> Fill in your PIN code and address to see your order summary and payment options.</p>{trust}</> : (
        <>
          <section className="co-step reveal">
            <h2>Order summary</h2>
            {eta && <p className="co-eta"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7" /><circle cx="7" cy="17" r="1.6" /><circle cx="17" cy="17" r="1.6" /></svg><span>Estimated delivery: <b>{eta}</b></span></p>}
            <div className="co-sum">
              {items.map((i) => <div className="li" key={i.id + i.size + (i.color || "")}><div className="thumb">{i.image && <img src={opt(i.image, 128)} alt={i.name} loading="lazy" decoding="async" />}</div><div><h3>{i.name}</h3><small>{i.bundle ? (i.bundle === "kit" ? "Kit" : "Combo") : /^\d+$/.test(i.size) ? packName(i.size) : i.size}{i.colorName ? ` · ${i.colorName}` : ""}</small>
                <div className="co-qty"><button type="button" aria-label="Decrease quantity" onClick={() => setQty(i.id, i.size, i.qty - 1, i.color)}>−</button><span>{i.qty}</span><button type="button" aria-label="Increase quantity" onClick={() => setQty(i.id, i.size, Math.min(10, i.qty + 1), i.color)}>+</button><button type="button" className="rm" onClick={() => remove(i.id, i.size, i.color)}>Remove</button></div></div><b>{inr(i.price * i.qty)}</b></div>)}
              <div className="code-row">{rule ? <div className="code-ok"><b>{rule.code}</b> applied <button type="button" onClick={() => { setRule(null); setCode(""); setCodeMsg(null); }}>Remove</button></div> : <><input aria-label="Discount code" placeholder="Discount code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} /><button type="button" className="btn alt" onClick={applyCode}>Apply</button></>}</div>
              {codeMsg && <p className={"hint" + (codeMsg.ok ? " ok" : " bad")}>{codeMsg.t}</p>}
              <div className="line"><span>Items</span><span>{inr(price.subtotal)}</span></div>
              {price.couponDiscount > 0 && <div className="line save"><span>{rule ? `Discount code (${rule.code})` : "Combo saving"}</span><span>−{inr(price.couponDiscount)}</span></div>}
              {price.planSaving > 0 && <div className="line save"><span>{plan === "online" ? "Online payment saving" : "Pay-now saving"}</span><span>−{inr(price.planSaving)}</span></div>}
              <div className="line"><span>Shipping</span><span>{price.shipping ? inr(price.shipping) : "Free"}</span></div>
              {plan !== "online" && <div className="line"><span>COD charge</span><span>{price.codCharge ? inr(price.codCharge) : "None"}</span></div>}
              <div className="line tot"><span>Total</span><span>{inr(price.total)}</span></div>
              {plan !== "online" && price.payNow > 0 && <div className="line split"><span>{token > 0 ? "Pay now to confirm" : "Pay now"}</span><span>{inr(price.payNow)}</span></div>}
              {plan !== "online" && <div className="line split"><span>{price.payNow > 0 ? "Pay in cash on delivery" : "Pay in cash on delivery (total)"}</span><span>{inr(price.due)}</span></div>}
            </div>
          </section>

          <section className="co-step reveal">
            <h2>Payment</h2>
            <div className="pay-opts" role="radiogroup" aria-label="Payment option">
              {plans.includes("online") && (() => { const pl = "online"; return (
                <label className={"pay-opt" + (plan === pl ? " on" : "") + " is-online"}>
                  {chip(pl) && <span className="pay-chip free">{chip(pl)}</span>}
                  <input type="radio" name="plan" value={pl} checked={plan === pl} onChange={() => setPlan(pl)} />
                  <span className="dot" />
                  <span className="pt"><b>{planInfo[pl].t}</b><small>{planInfo[pl].d}</small></span>
                  <span className="pa">{inr(quoteFor(pl).total)}</span>
                </label>); })()}
              {subs.length > 0 && (
                <label className={"pay-opt is-cod" + (plan !== "online" ? " on" : "")}>
                  <input type="radio" name="plan" value="cod" checked={plan !== "online"} onChange={() => setPlan(subs[0])} />
                  <span className="dot" />
                  <span className="pt"><b>Cash on delivery</b><small>Choose how you want to pay.</small></span>
                </label>
              )}
              {plan !== "online" && subs.length > 0 && (
                <div className="pay-sub">
                  {subs.map((pl) => (
                    <label key={pl} className={"pay-opt is-cod" + (plan === pl ? " on" : "")}>
                      {chip(pl) && <span className="pay-chip cod">{chip(pl)}</span>}
                      <input type="radio" name="plan2" value={pl} checked={plan === pl} onChange={() => setPlan(pl)} />
                      <span className="dot" />
                      <span className="pt"><b>{pl === "full" ? "Pay everything on delivery" : `Pay ${cfg.plans?.[pl]?.pct}% online now`}</b><small>{pl === "full" ? "Pay in cash when it arrives. We confirm your number on WhatsApp first." : <>Pay <b>{inr(quoteFor(pl).payNow)}</b> now, <b>{inr(quoteFor(pl).due)}</b> on delivery.</>}</small></span>
                      <span className="pa">{inr(quoteFor(pl).total)}</span>
                    </label>
                  ))}
                </div>
              )}
              {!plans.length && <p className="msg-err">No payment option is available right now. Please try again later.</p>}
            </div>
            {plan === "full" && token > 0 && <p className="co-token" role="status">{tokenMessage(token)}</p>}
          </section>

          {err && <p className="msg-err" role="alert">{err}</p>}
          {wa.open && (
            <div className="wa-ov" onClick={(e) => { if (e.target === e.currentTarget) setWa((x) => ({ ...x, open: false })); }}>
            <div className="wa-box" role="dialog" aria-modal="true" aria-label="Confirm your number on WhatsApp">
              <button type="button" className="wa-x" aria-label="Close" onClick={() => setWa((x) => ({ ...x, open: false }))}>×</button>
              <b>Confirm your number on WhatsApp</b>
              <p>{wa.msg && wa.wait === 0 && !wa.code && !wa.checking && /isn't|Couldn't|Setup|wait|valid|backend/i.test(wa.msg) ? "We couldn't send the code to" : "We sent a 4-digit code to"} <span>+91 {digits(f.phone).replace(/(\d{2})\d{5}(\d{3})/, "$1•••••$2")}</span> on WhatsApp.</p>
              <input className="wa-code" inputMode="numeric" autoComplete="one-time-code" maxLength={4} autoFocus placeholder="• • • •" aria-label="4-digit code" value={wa.code} disabled={wa.checking}
                onChange={(e) => { const v = e.target.value.replace(/\D/g, "").slice(0, 4); setWa((x) => ({ ...x, code: v, msg: "" })); if (v.length === 4) checkWA(v); }} />
              {wa.checking && <small>Checking…</small>}
              {wa.msg && <small className="wa-bad" role="alert">{wa.msg}</small>}
              <div className="wa-acts">
                <button type="button" onClick={() => { setWa((x) => ({ ...x, open: false })); setTimeout(() => document.getElementById("phone")?.focus(), 50); }}>Edit number</button>
                <button type="button" disabled={wa.wait > 0} onClick={sendWA}>{wa.wait > 0 ? `Resend code in ${wa.wait}s` : "Resend code"}</button>
              </div>
            </div>
            </div>
          )}
          <button className={"btn co-pay " + (plan === "online" ? "co-pay-online" : "co-pay-cod")} type="submit" disabled={busy || wa.open || !plans.length}>{label}</button>
          <div className="secure-row"><span>Secure payment by Razorpay</span><span>Your card details never touch our server</span></div>
          {trust}
          <p className="secure">By ordering you agree to our <Link className="link" href="/policies/terms" style={{ fontSize: 12 }} onClick={onClose}>Terms</Link>.</p>
        </>
      )}
      {!addrOk && err && <p className="msg-err" role="alert">{err}</p>}
    </form>
  );
}
