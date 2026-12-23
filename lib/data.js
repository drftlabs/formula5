import { demoFor } from "./demoReviews";
import { publicClient } from "./supabase/server";
import * as fb from "./fallback";

// All storefront reads. Falls back to demo data when Supabase isn't configured yet.
async function q(table, build, fallback) {
  const sb = publicClient();
  if (!sb) return fallback;
  let query = sb.from(table).select("*");
  if (build) query = build(query);
  const { data, error } = await query;
  if (error) { console.error(`[data:${table}]`, error.message); return fallback; }
  return data;
}

// Your Supabase may still hold the old store's rows (sneakers, old slides and blocks). Anything that is not
// OOMPH shaped is ignored, so the storefront always shows OOMPH. Empty tables fall back to built-in data.
const OLD = /taeken|sneaker|street series|drop 01/i;
const KNOWN_BLOCKS = ["hero", "categories", "concerns", "products", "routine", "editorial", "promos", "why", "testimonials", "newsletter"];
const nonEmpty = (rows, fallback) => (Array.isArray(rows) && rows.length ? rows : fallback);

export async function getSettings() {
  const sb = publicClient();
  if (!sb) return fb.SETTINGS;
  const { data } = await sb.from("site_settings").select("value").eq("key", "site").maybeSingle();
  const v = data?.value || {};
  if (OLD.test(JSON.stringify(v))) return fb.SETTINGS;
  const { disclaimer, return_days, exchange_days, ...rest } = v;
  return { ...fb.SETTINGS, ...rest };
}
export async function getTags() {
  const rows = await q("tags", (x) => x.order("sort_order"), null);
  return rows && rows.some((t) => t.slug === "new") && rows.some((t) => t.slug === "bestseller") ? rows : fb.TAGS;
}
export const getColors = () => q("colors", (x) => x.order("sort_order"), fb.COLORS);
export async function getCollections() {
  const rows = await q("collections", (x) => x.order("sort_order"), fb.COLLECTIONS);
  return rows.filter((c) => !c.kanji && !OLD.test(c.name || ""));
}
export async function getCategories() { return nonEmpty(await q("categories", (x) => x.eq("active", true).order("sort_order"), null), fb.CATEGORIES); }
export async function getConcerns() { return nonEmpty(await q("concerns", (x) => x.eq("active", true).order("sort_order"), null), fb.CONCERNS); }
// Approved reviews only. Placeholder reviews are shown just while Supabase isn't connected.
// Home page: a spread of reviews across products (best rated first, no more than two per product).
export async function getReviews(limit = 6) {
  const sb = publicClient();
  if (!sb) {
    const seen = {}, out = [];
    for (const r of [...fb.REVIEWS].sort((x, y) => y.rating - x.rating || (y.body.length - x.body.length))) {
      if ((seen[r.product_slug] = (seen[r.product_slug] || 0) + 1) > 2) continue;
      if (out.some((o) => o.body === r.body)) continue;
      out.push(r); if (out.length >= limit) break;
    }
    return out;
  }
  const { data, error } = await sb.from("reviews").select("*").eq("approved", true).eq("featured", true).order("created_at", { ascending: false }).limit(limit);
  return error ? [] : data;
}
// Product page: every review for one product, plus the average.
export async function getProductReviews(slug) {
  const sb = publicClient();
  let list = [];
  const sample = async () => { const st = await getSettings(); if (st.demo_reviews === false || st.demo_reviews === "false") return []; const pr = fb.PRODUCTS.find((x) => x.slug === slug); return pr && !pr.bundle_type ? demoFor(slug, pr.category).map((r) => ({ ...r, date: r.review_date })) : []; };
  if (!sb) list = await sample();
  else {
    const { data } = await sb.from("reviews").select("*").eq("approved", true).eq("product_slug", slug).order("created_at", { ascending: false });
    list = (data || []).map((r) => ({ ...r, date: r.review_date || r.created_at }));
    if (!list.length) list = await sample(); // testing: products with no reviews show sample ones until you switch this off in Admin > Reviews
  }
  const today = new Date(Date.now() + 19800000).toISOString().slice(0, 10);
  list = list.map((r) => (r.demo && r.date && String(r.date).slice(0, 10) > today ? { ...r, date: today } : r));
  list = list.sort((a, b) => String(b.date || "").localeCompare(String(a.date || ""))).map((r, i) => ({ ...r, id: r.id || "r" + i }));
  const avg = list.length ? list.reduce((t, r) => t + r.rating, 0) / list.length : 0;
  return { list, count: list.length, avg: Math.round(avg * 10) / 10 };
}
// The three "most helpful" reviews: highest rating first, then the more detailed, then the newer.
export const topReviews = (list, n = 3) => [...list].sort((a, b) => b.rating - a.rating || (b.body || "").length - (a.body || "").length || String(b.date || "").localeCompare(String(a.date || ""))).slice(0, n);
export async function getSlides() {
  const rows = await q("slides", (x) => x.eq("active", true).order("sort_order"), null);
  return nonEmpty((rows || []).filter((r) => r.subtext != null && !OLD.test(`${r.kicker} ${r.title}`)), fb.SLIDES);
}
export async function getBlocks() {
  const rows = await q("blocks", (x) => x.eq("enabled", true).order("sort_order"), null);
  const ok = (rows || []).filter((b) => KNOWN_BLOCKS.includes(b.type));
  return ok.some((b) => b.type === "hero") && ok.length >= 4 ? ok : fb.BLOCKS;
}

export function attachTags(products, tags) {
  const map = Object.fromEntries(tags.map((t) => [t.slug, t]));
  return products.map((p) => ({ ...p, tagObjs: (p.tags || []).map((s) => map[s]).filter(Boolean) }));
}

export const inCollection = (p, id) => p.collection_id === id || (p.collection_ids || []).includes(id);

// Featured order for the shop: these 17 first, in this order, then everything else in its usual order.
const FEATURED_FIRST = ["back-facial","body-buff","soft-pits","soft-after-wax","soft-elbows","t-zone-mask","vitamin-c-glow","glow-wash","tired-eyes-roll-on","overnight-smooth","scalp-champi-oil","happy-curls","frizz-off","hairline-roll-on","soft-heels","soft-cuticles","soft-lips"];
const featuredRank = (p) => { const i = FEATURED_FIRST.indexOf(p.slug); return i < 0 ? 999 : i; };

// A kit or combo is in stock only when every product inside has stock (pack of 1). It is hidden when a product inside is hidden or missing.
function resolveBundles(list) {
  const by = Object.fromEntries(list.filter((p) => !p.bundle_type).map((p) => [p.slug, p]));
  return list.flatMap((p) => {
    if (!p.bundle_type) return [p];
    const items = Array.isArray(p.bundle_items) ? p.bundle_items : [];
    if (!items.length || items.some((i) => !by[i.slug])) return [];
    const stock = Math.min(...items.map((i) => Number(by[i.slug].sizes?.["1"]) || 0));
    const inside = items.map((i) => ({ slug: i.slug, name: i.name, net: i.net_quantity, image: (by[i.slug].images || [])[0] || "" }));
    return [{ ...p, sizes: { "1": stock }, inside }];
  });
}
// Kits first, then combos (by their sort order).
export const sortBundles = (l) => [...l].sort((a, b) => (a.bundle_type === b.bundle_type ? 0 : a.bundle_type === "kit" ? -1 : 1) || (a.sort_order || 0) - (b.sort_order || 0));

export async function getProducts({ collectionId, tag, category, concern, search, sort, limit, ids, excludeId, bundles } = {}) {
  const tags = await getTags();
  const filters = (x, modern) => {
    if (collectionId) x = modern ? x.or(`collection_id.eq.${collectionId},collection_ids.cs.{${collectionId}}`) : x.eq("collection_id", collectionId);
    if (tag) x = x.contains("tags", [tag]);
    if (ids) x = x.in("id", ids);
    return x;
  };
  // "modern" uses columns added by migration_2.sql; if that hasn't been run yet we quietly fall back to the original columns.
  let list = await q("products", (x) => filters(x.order("featured", { ascending: false }).order("sort_order").order("created_at", { ascending: false }), true), null);
  // only OOMPH products (they carry packs); old sneaker rows are ignored. Nothing usable -> built-in catalogue.
  list = (list || []).filter((p) => Array.isArray(p.packs) && p.packs.length && !OLD.test(p.name || "") && p.active !== false); // active=false is a draft: hidden from the shop
  if (!list.length && !collectionId && !ids) list = fb.PRODUCTS.filter((p) => p.active !== false);
  list = resolveBundles(list); // kits and combos: stock from the products inside; hidden if one inside is missing
  if (bundles === "only") list = list.filter((p) => p.bundle_type);
  else if (bundles !== "include") list = list.filter((p) => !p.bundle_type);
  // fallback data ignores query filters, so filter again in JS (harmless for real data)
  if (collectionId) list = list.filter((p) => inCollection(p, collectionId));
  if (tag) list = list.filter((p) => (p.tags || []).includes(tag));
  if (category) list = list.filter((p) => p.category === category);
  if (concern) list = list.filter((p) => (p.concerns || []).includes(concern));
  if (ids) list = list.filter((p) => ids.includes(p.id));
  if (excludeId) list = list.filter((p) => p.id !== excludeId);
  if (search) { const s = search.toLowerCase(); list = list.filter((p) => p.name.toLowerCase().includes(s)); }
  if (sort === "price-asc") list = [...list].sort((a, b) => a.price - b.price);
  if (sort === "price-desc") list = [...list].sort((a, b) => b.price - a.price);
  if (!sort || sort === "featured") list = [...list].sort((a, b) => featuredRank(a) - featuredRank(b)); // stable: others keep their order
  if (limit) list = list.slice(0, limit);
  const ratings = await getRatings();
  return attachTags(list, tags).map((p) => (ratings[p.slug] ? { ...p, rating: ratings[p.slug] } : p));
}

// Average rating per product from approved reviews, e.g. { "slug": { avg: 4.6, count: 31 } }. Products with no reviews are absent.
export async function getRatings() {
  const sb = publicClient();
  let rows;
  if (!sb) rows = fb.REVIEWS.map((r) => ({ product_slug: r.product_slug, rating: r.rating }));
  else { const { data } = await sb.from("reviews").select("product_slug,rating").eq("approved", true).limit(5000); rows = data || []; }
  const acc = {};
  for (const r of rows) { const a = (acc[r.product_slug] ||= { t: 0, count: 0 }); a.t += Number(r.rating) || 0; a.count++; }
  return Object.fromEntries(Object.entries(acc).map(([k, a]) => [k, { avg: Math.round((a.t / a.count) * 10) / 10, count: a.count }]));
}
export async function getProductBySlug(slug) {
  const list = await getProducts({ bundles: "include" });
  return list.find((p) => p.slug === slug) || null;
}
export async function getCollectionBySlug(slug) {
  const list = await getCollections();
  return list.find((c) => c.slug === slug) || null;
}
export async function getPageOverride(slug) {
  const sb = publicClient();
  if (!sb) return null;
  const { data } = await sb.from("pages").select("title,body").eq("slug", slug).maybeSingle();
  return data || null;
}
export const inStock = (p) => Object.values(p.sizes || {}).some((n) => Number(n) > 0);
// Shows the cheapest pack first; packs are optional so rows without packs still work.
export const packsOf = (p) => (Array.isArray(p.packs) && p.packs.length ? p.packs : [{ n: 1, price: p.price, mrp: p.compare_price }]);
