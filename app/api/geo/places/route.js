import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
const hits = new Map();
const limited = (ip) => { const now = Date.now(), a = (hits.get(ip) || []).filter((t) => now - t < 60e3); a.push(now); hits.set(ip, a); if (hits.size > 5000) hits.clear(); return a.length > 40; };
const H = { "Cache-Control": "no-store" };

// Address suggestions for the Area field. The Google key stays on the server (GOOGLE_MAPS_API_KEY) and never reaches the browser.
// If the key is missing or Google fails, we return an empty list and checkout carries on.
export async function GET(req) {
  try {
    const key = process.env.GOOGLE_MAPS_API_KEY; if (!key) return NextResponse.json({ items: [] }, { headers: H });
    if (limited((req.headers.get("x-forwarded-for") || "x").split(",")[0].trim())) return NextResponse.json({ items: [] }, { status: 429, headers: H });
    const u = new URL(req.url), q = String(u.searchParams.get("q") || "").trim().slice(0, 80), pin = String(u.searchParams.get("pin") || "").replace(/\D/g, "").slice(0, 6);
    if (q.length < 3) return NextResponse.json({ items: [] }, { headers: H });
    const r = await fetch("https://places.googleapis.com/v1/places:autocomplete", { method: "POST", headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key }, body: JSON.stringify({ input: pin.length === 6 ? `${q}, ${pin}` : q, includedRegionCodes: ["in"], languageCode: "en" }), signal: AbortSignal.timeout(4000) });
    if (!r.ok) return NextResponse.json({ items: [] }, { headers: H });
    const d = await r.json();
    const items = (d.suggestions || []).map((s) => s.placePrediction?.text?.text).filter(Boolean).slice(0, 5);
    return NextResponse.json({ items }, { headers: H });
  } catch { return NextResponse.json({ items: [] }, { headers: H }); }
}
