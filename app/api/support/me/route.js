import { NextResponse } from "next/server";
import { serviceClient, sessionClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
// Prefill for the "Send to the team" form when the customer is signed in. Returns only their own details.
export async function GET() {
  const H = { "Cache-Control": "no-store" };
  try {
    const { data } = await sessionClient().auth.getUser(); const u = data?.user;
    if (!u) return NextResponse.json({ signedIn: false }, { headers: H });
    let name = u.user_metadata?.name || "", phone = "";
    const sb = serviceClient();
    if (sb) { const { data: o } = await sb.from("orders").select("name,phone").eq("user_id", u.id).order("created_at", { ascending: false }).limit(1).maybeSingle(); name = name || o?.name || ""; phone = o?.phone || ""; }
    return NextResponse.json({ signedIn: true, name, email: u.email || "", phone }, { headers: H });
  } catch { return NextResponse.json({ signedIn: false }, { headers: H }); }
}
