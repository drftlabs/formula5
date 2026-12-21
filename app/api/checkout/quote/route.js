import { NextResponse } from "next/server";
import { serviceClient } from "@/lib/supabase/server";
import { assess } from "@/lib/riskData";

export const dynamic = "force-dynamic";
const hits = new Map();
const limited = (ip) => { const now = Date.now(), a = (hits.get(ip) || []).filter((t) => now - t < 60e3); a.push(now); hits.set(ip, a); if (hits.size > 5000) hits.clear(); return a.length > 20; };

// Tells the checkout whether a small online token is needed to place a cash-on-delivery order. The answer is only an amount:
// no reasons, no flags and no history ever leave the server.
export async function POST(req) {
  const h = { "Cache-Control": "no-store" };
  try {
    if (limited((req.headers.get("x-forwarded-for") || "x").split(",")[0].trim())) return NextResponse.json({ token: 0 }, { status: 429, headers: h });
    const sb = serviceClient(); if (!sb) return NextResponse.json({ token: 0 }, { headers: h });
    const b = await req.json().catch(() => ({}));
    const total = Number(b.total) || 0;
    if (b.plan !== "full" || total <= 0) return NextResponse.json({ token: 0 }, { headers: h });
    const r = await assess(sb, { total, plan: "full", phone: String(b.phone || "").slice(0, 20), pin: String(b.pin || "").slice(0, 6) });
    return NextResponse.json({ token: r.token || 0 }, { headers: h });
  } catch { return NextResponse.json({ token: 0 }, { headers: h }); }
}
