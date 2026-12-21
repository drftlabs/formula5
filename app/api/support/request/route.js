import { NextResponse } from "next/server";
import { serviceClient, sessionClient } from "@/lib/supabase/server";
import { sendEmail, adminMessageEmail, messageReceiptEmail } from "@/lib/email";

export const dynamic = "force-dynamic";
const H = { "Cache-Control": "no-store" };
const clean = (v, n) => String(v ?? "").trim().slice(0, n);
const hits = new Map();
const limited = (ip) => { const now = Date.now(), a = (hits.get(ip) || []).filter((t) => now - t < 60 * 60 * 1000); a.push(now); hits.set(ip, a); if (hits.size > 5000) hits.clear(); return a.length > 5; };

// "Send to the team": saved to the messages table as a "Chat request" with the last 8 chat lines, then the usual emails go out.
export async function POST(req) {
  try {
    if (limited((req.headers.get("x-forwarded-for") || "x").split(",")[0].trim())) return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429, headers: H });
    const b = await req.json().catch(() => ({}));
    if (clean(b.website, 50)) return NextResponse.json({ ok: true, ref: "OM-MSG" }, { headers: H }); // honeypot
    let email = clean(b.email, 200).toLowerCase();
    try { const { data } = await sessionClient().auth.getUser(); if (data?.user?.email) email = data.user.email.toLowerCase(); } catch {} // signed-in: email is locked to the account
    const chat = (Array.isArray(b.history) ? b.history : []).slice(-8).map((l) => `${l.from === "you" ? "Customer" : "Bot"}: ${clean(l.text, 300)}`).join("\n");
    const m = { type: "contact", name: clean(b.name, 120), email, phone: clean(b.phone, 30), order_number: clean(b.order, 40).toUpperCase(), category: "Chat request", subject: "Chat request", message: clean(b.question, 2000) };
    if (!m.name || !/^\S+@\S+\.\S+$/.test(m.email) || m.phone.replace(/\D/g, "").length < 10 || m.message.length < 5) return NextResponse.json({ error: "Please fill in your name, a valid email, a 10-digit mobile number and your question." }, { status: 400, headers: H });
    const sb = serviceClient(); if (!sb) return NextResponse.json({ error: "The store backend isn't connected yet." }, { status: 503, headers: H });
    const row = { ...m, message: m.message + (chat ? `\n\n--- Chat so far ---\n${chat}` : "") };
    const { data, error } = await sb.from("messages").insert(row).select("id").single();
    if (error) return NextResponse.json({ error: "Sorry, something went wrong. Please email us instead." }, { status: 500, headers: H });
    const ref = "OM-M" + data.id.slice(0, 6).toUpperCase();
    await sendEmail({ to: m.email, ...messageReceiptEmail(m, ref) });
    if (process.env.ADMIN_NOTIFY_EMAIL) await sendEmail({ to: process.env.ADMIN_NOTIFY_EMAIL, ...adminMessageEmail(row) });
    return NextResponse.json({ ok: true, ref }, { headers: H });
  } catch { return NextResponse.json({ error: "Sorry, something went wrong. Please email us instead." }, { status: 500, headers: H }); }
}
