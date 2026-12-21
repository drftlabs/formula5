import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
const hits = new Map();
const limited = (ip) => { const now = Date.now(), a = (hits.get(ip) || []).filter((t) => now - t < 60e3); a.push(now); hits.set(ip, a); if (hits.size > 5000) hits.clear(); return a.length > 10; };
const H = { "Cache-Control": "no-store" };

// "Use my location": turns coordinates into an address on the server. Failure just returns {} and the customer types it in.
export async function POST(req) {
  try {
    const key = process.env.GOOGLE_MAPS_API_KEY; if (!key) return NextResponse.json({}, { headers: H });
    if (limited((req.headers.get("x-forwarded-for") || "x").split(",")[0].trim())) return NextResponse.json({}, { status: 429, headers: H });
    const b = await req.json().catch(() => ({})), lat = Number(b.lat), lng = Number(b.lng);
    if (!(lat >= 6 && lat <= 37.5 && lng >= 68 && lng <= 98)) return NextResponse.json({}, { headers: H });
    const r = await fetch(`https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${key}&region=in&language=en`, { signal: AbortSignal.timeout(4000) });
    const d = await r.json(), c = d.results?.[0]?.address_components || [];
    const get = (t) => c.find((x) => x.types?.includes(t))?.long_name || "";
    return NextResponse.json({
      line1: [get("premise"), get("street_number"), get("route")].filter(Boolean).join(", "),
      area: get("sublocality_level_1") || get("sublocality") || get("neighborhood"), pin: get("postal_code").replace(/\D/g, "").slice(0, 6),
      city: get("locality") || get("administrative_area_level_2"), state: get("administrative_area_level_1"),
    }, { headers: H });
  } catch { return NextResponse.json({}, { headers: H }); }
}
