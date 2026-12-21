import { NextResponse } from "next/server";
import { serviceClient, sessionClient } from "@/lib/supabase/server";
import { getProducts, getSettings } from "@/lib/data";
import { answer, orderAnswer } from "@/lib/support";

export const dynamic = "force-dynamic";
const H = { "Cache-Control": "no-store" };
const hits = new Map();
const limited = (ip) => { const now = Date.now(), a = (hits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000); a.push(now); hits.set(ip, a); if (hits.size > 5000) hits.clear(); return a.length > 40; };
const COLS = "order_number,status,courier,email,phone,user_id,created_at";

// Rule-based support answers. No AI service, no new API key. Never returns address, phone or email.
export async function POST(req) {
  try {
    const ip = (req.headers.get("x-forwarded-for") || "x").split(",")[0].trim();
    if (limited(ip)) return NextResponse.json({ text: "That is a lot of messages. Please try again in a few minutes, or send your question to the team.", chips: ["Send to the team"] }, { status: 429, headers: H });
    const b = await req.json().catch(() => ({}));
    const text = String(b.message || "").trim().slice(0, 300);
    if (!text) return NextResponse.json({ text: "Hi. What is bugging you?", chips: ["Track my order", "Delivery time", "Cash on delivery"] }, { headers: H });
    let user = null; try { const { data } = await sessionClient().auth.getUser(); user = data?.user || null; } catch {}
    const [settings, products] = await Promise.all([getSettings(), getProducts()]);
    const r = answer(text, { settings, products, signedIn: !!user });
    const sb = serviceClient();
    if (r.action?.type === "lookup" && sb) {
      const { data } = await sb.from("orders").select(COLS).eq("order_number", r.action.order).neq("status", "pending_payment").maybeSingle();
      const last10 = (v) => String(v || "").replace(/\D/g, "").slice(-10);
      const ok = data && ((r.action.email && String(data.email || "").toLowerCase() === r.action.email) || (r.action.phone && last10(data.phone) === r.action.phone));
      const a = orderAnswer(ok ? [data] : [], { email: ok ? r.action.email : "" });
      return NextResponse.json({ text: a.text, chips: a.chips, links: a.links || [] }, { headers: H });
    }
    if (r.action?.type === "latest" && sb && user) {
      const { data } = await sb.from("orders").select(COLS).eq("user_id", user.id).neq("status", "pending_payment").order("created_at", { ascending: false }).limit(3);
      const a = orderAnswer(data || [], { email: user.email || "" });
      return NextResponse.json({ text: a.text, chips: a.chips, links: a.links || [] }, { headers: H });
    }
    if ((r.action?.type === "lookup" || r.action?.type === "latest") && !(sb && (r.action.type === "lookup" || user))) return NextResponse.json({ text: r.action.type === "latest" ? "Please log in to see your orders, or send me your order number and the email or mobile used on it." : "Order lookup is not available right now. Please send your question to the team.", chips: ["Send to the team"] }, { headers: H });
    return NextResponse.json({ text: r.text, chips: r.chips || [], links: r.links || [], ask: r.ask || null, human: r.action?.type === "human" || r.action?.type === "unknown" }, { headers: H });
  } catch { return NextResponse.json({ text: "Something went wrong on our side. Please send your question to the team.", chips: ["Send to the team"], human: true }, { status: 200, headers: H }); }
}
