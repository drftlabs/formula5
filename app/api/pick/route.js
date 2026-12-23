import { NextResponse } from "next/server";
import { getProducts } from "@/lib/data";
import { cardOf } from "@/lib/publicProduct";

export const dynamic = "force-dynamic";
const inStock = (p) => Object.values(p.sizes || {}).some((n) => Number(n) > 0);
const list = (s) => String(s || "").split(",").map((x) => x.trim()).filter(Boolean).slice(0, 24);

// ?slugs=a,b  -> those products (wishlist)
// ?q=text     -> search suggestions
// ?like=a,b   -> "you may also like" for what is in the bag
export async function GET(req) {
  const u = new URL(req.url), slugs = list(u.searchParams.get("slugs")), like = list(u.searchParams.get("like")), q = String(u.searchParams.get("q") || "").trim().toLowerCase().slice(0, 40);
  const all = await getProducts({ bundles: "include" });
  let out = [];
  if (slugs.length) out = slugs.map((s) => all.find((p) => p.slug === s)).filter(Boolean);
  else if (q.length >= 2) {
    const hay = (p) => [p.name, p.subtitle, p.use_case, p.category, ...(p.tags || [])].join(" ").toLowerCase();
    const words = q.split(/\s+/);
    out = all.filter((p) => words.every((w) => hay(p).includes(w))).sort((a, b) => (a.name.toLowerCase().startsWith(q) ? 0 : 1) - (b.name.toLowerCase().startsWith(q) ? 0 : 1)).slice(0, 5);
  } else if (like.length) {
    const inBag = all.filter((p) => like.includes(p.slug)), cats = new Set(inBag.map((p) => p.category));
    const score = (p) => (cats.has(p.category) ? 2 : 0) + (p.badge === "bestseller" ? 2 : 0) + (p.featured ? 1 : 0);
    out = all.filter((p) => !like.includes(p.slug) && !p.bundle_type && inStock(p)).sort((a, b) => score(b) - score(a)).slice(0, 3);
  }
  return NextResponse.json({ items: out.map(cardOf) }, { headers: { "Cache-Control": "no-store" } });
}
