import SEED from "./products.seed.json";

// Used only when Supabase env vars are missing (local preview). Mirrors supabase/seed.sql, except stock is 50 so the preview is usable.
export const SETTINGS = {
  business_name: "OOMPH", legal_name: "", address: "",
  contact_email: "", contact_phone: "", gst_number: "", instagram: "",
  ticker: ["Pick a pack of 3 and save 15%"],
  free_shipping_min: 399, shipping_fee: 49, dispatch_days: "1–2 business days", delivery_days: "3–5 business days",
  refund_days: 7, jurisdiction: "", grievance_name: "", manufacturer: "",
  cod_enabled: true, chat_enabled: false, sales_mode: "manual", sales_number: 450, sales_min: 25, stats_on: true, demo_reviews: true, stats_title: "The numbers", stats_rows: "89%|said skin felt softer after 2 weeks*\n86%|would buy it again*\n94%|liked how it smells*", stats_note: "", cod_fee: 99, online_disc_type: "percent", online_disc_value: 10, online_disc_cap: 0, online_ship_mode: "free", p1_pct: 20, p1_save: 0, p1_free_ship: true, p1_waive_cod: true, p2_pct: 0, p2_save: 0, p2_free_ship: true, p2_waive_cod: true, cod_full_enabled: true, whatsapp: "",
};

export const TAGS = [];
export const COLORS = [];
export const COLLECTIONS = [];

// The five ranges. accent = the range colour (--c); soft and deep shades come from CSS via data-range.
export const CATEGORIES = [
  { id: "cat-body", name: "Body", slug: "body", accent: "#FF6A2C", description: "Skin with a bit of oomph." },
  { id: "cat-hair", name: "Hair", slug: "hair", accent: "#D6A6FF", description: "Hair that behaves." },
  { id: "cat-face", name: "Face and teeth", slug: "face", accent: "#FFD95E", description: "Face things." },
  { id: "cat-beard", name: "Beard", slug: "beard", accent: "#BEDB72", description: "Less scratch." },
  { id: "cat-feet", name: "Hands, feet, lips", slug: "feet", accent: "#FF9BBC", description: "The far ends." },
  { id: "cat-shave", name: "Shave", slug: "shave", accent: "#FF6A2C", description: "Close, calm, done." },
].map((c, i) => ({ image: "", banner: "", banner_mobile: "", active: true, sort_order: i * 10, ...c }));

// "Pick your problem" chips. Each opens one product (see lib/problems.js).
export const CONCERNS = [
  { id: "con-my-thighs-rub", name: "My thighs rub", slug: "my-thighs-rub" },
  { id: "con-my-back-sweats", name: "My back sweats", slug: "my-back-sweats" },
  { id: "con-my-hair-hates-rain", name: "My hair hates rain", slug: "my-hair-hates-rain" },
  { id: "con-my-beard-scratches", name: "My beard scratches", slug: "my-beard-scratches" },
  { id: "con-my-heels-snag", name: "My heels snag the bedsheet", slug: "my-heels-snag" },
  { id: "con-my-nose-shines", name: "My nose shines", slug: "my-nose-shines" },
  { id: "con-helmet-ruined-my-hair", name: "Helmet ruined my hair", slug: "helmet-ruined-my-hair" },
  { id: "con-chai-stained-my-teeth", name: "Chai stained my teeth", slug: "chai-stained-my-teeth" },
].map((c, i) => ({ image: "", icon: "eyes", accent: "#FF6A2C", active: true, sort_order: i * 10, ...c }));

export const SLIDES = [];
export const BLOCKS = [];
export const REVIEWS = []; // no sample reviews: the site shows reviews only after real, approved ones exist

export const PRODUCTS = SEED.map((p) => ({
  id: "p-" + p.slug, name: p.name, slug: p.slug, sku: p.sku, old_sku: p.old_sku, price: p.packs[0].price, compare_price: p.packs[0].mrp,
  description: p.description || "", subtitle: p.subtitle || "", details: "", images: p.images || [], image_alt: p.image_alt || [], colors: [],
  tagline: p.tagline || "", benefits: p.benefits || "", for_chips: p.for_chips || [], how_to_use: p.how_to_use || "", careful: p.careful || "",
  ideal_customer: p.ideal_customer || "", ingredients_raw: p.ingredients_raw || "", top_ingredients: p.top_ingredients || [], net_quantity: p.net_quantity || "",
  pairs_with: p.pairs_with || "", check_before_sale: p.check_before_sale || "", seo_title: p.seo_title || "", seo_description: p.seo_description || "",
  tags: [], category: p.category, ...(p.bundle_type ? { bundle_type: p.bundle_type, bundle_items: p.bundle_items, use_case: p.use_case, bought_separately: p.bought_separately, free_gift: p.free_gift } : {}), concerns: p.concerns || [],
  packs: p.packs.map((k) => ({ n: k.n, price: k.price, mrp: k.mrp, sku: k.sku })),
  sizes: Object.fromEntries(p.packs.map((k) => [k.n, 50])),
  collection_id: null, active: p.active !== false, accent: p.accent, sort_order: p.sort_order,
}));
