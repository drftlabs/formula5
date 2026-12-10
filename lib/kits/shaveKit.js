// ONE editable file for the /shave-kit page: copy, ritual steps, product blurbs, FAQ and comparison.
// Prices, MRPs, stock and kit images come from the database (products table), NEVER from here.
//
// TODO (brand team) – items marked TODO are intentionally empty so nothing is invented:
//  - item.mrp          individual MRP of each product (enables "Worth ₹X if bought separately")
//  - item.hero         key ingredient / material with % (shows as "Hero: [HERO ACTIVE %]" until filled)
//  - item.slug         slug of the product's own page (enables the "Full details" link when that product exists)
//  - WHY.perShaveKit / WHY.perShaveCartridge   cost per shave numbers
//  - item.image        real product shots (SVG placeholders are used until then)
//
// CLAIM-REVIEW = wording copied from the packs/brief that reads like a performance claim. Review before launch.

export const KIT_SLUGS = { premium: "premium-shave-kit", starter: "starter-shave-kit" };
export const REFILL_SLUG = "shave-refill-pack"; // upsell is hidden if this product doesn't exist

export const HERO = {
  label: "FORMULA5 SHAVE RITUAL",
  title: "The complete shave. In one bag.",
  editorial: "Old-school shave. New-school skin care.",
  sub: "Safety razor, brush, blades and Formula5 skin care, packed in a travel pouch.",
  cta: "Choose your kit",
};

// Kit tiles. Price / MRP shown on the tiles come from the DB; everything else is here.
export const KITS = {
  premium: { key: "premium", badge: "Most complete", line: "7-step full ritual", itemCount: 9, stepCount: 7, ritual: "premium", short: "Premium", fullRitualLabel: "Full ritual (Premium)" },
  starter: { key: "starter", badge: "Essentials", line: "4-step quick shave", itemCount: 7, stepCount: 4, ritual: "starter", short: "Starter", fullRitualLabel: "Quick shave (Starter)" },
};
export const KIT_ORDER = ["premium", "starter"];

// ---- every product that can appear in a kit ----
// qty: units in each kit (0 = not in that kit). Blades show ×10 / ×20.
export const ITEMS = {
  razor: {
    name: "Safety Razor", size: "", qty: { premium: 1, starter: 1 }, image: "/kits/items/razor.webp", mrp: null, hero: null, slug: null,
    benefit: "CLOSE SHAVE | LESS PULL | LESS WASTE",
    lines: ["Chrome-finish butterfly head. Twist, load, shave.", "Knurled grip that doesn't slip with wet hands.", "Fits all standard double-edge blades."],
    heroLabel: "Chrome-finish butterfly head",
  },
  brush: {
    name: "Shaving Brush", size: "", qty: { premium: 1, starter: 1 }, image: "/kits/items/brush.webp", mrp: null, hero: null, slug: null,
    benefit: "SMOOTH GLIDE | SKIN PROTECTION | RICH LATHER", // CLAIM-REVIEW: "skin protection"
    lines: ["Soft synthetic bristles, cruelty-free.", // CLAIM-REVIEW: "cruelty-free" needs certification / proof
      "Builds rich lather from a little gel.", "Matte black handle, weighted base."],
    heroLabel: "Soft synthetic bristles",
  },
  blades: {
    name: "Double-Edge Blades", size: "", qty: { premium: 20, starter: 10 }, image: "/kits/items/blades.webp", gallery: false, mrp: null, hero: null, slug: null,
    benefit: "SHARP EDGE | CLEAN CUT | LONG LIFE", // TODO brand: confirm pack line
    lines: ["Double-edge stainless steel.", "4–6 shaves per blade.", "Pennies per shave, not rupees."],
    heroLabel: "Stainless steel",
  },
  scrub: {
    name: "Face Scrub", size: "100 g", qty: { premium: 1, starter: 0 }, image: "/kits/items/scrub.webp", mrp: null, hero: null, slug: null,
    benefit: "DEEP CLEANSE | EXFOLIATES | REFRESHES",
    lines: ["Walnut granules + activated charcoal.", "Clears the way for a closer shave."],
    heroLabel: "Walnut granules + activated charcoal",
  },
  oil: {
    name: "Pre-Shave Oil", size: "30 ml", qty: { premium: 1, starter: 0 }, image: "/kits/items/oil.webp", mrp: null, hero: null, slug: null,
    benefit: "SOFTENS BEARD | REDUCES FRICTION | PREPS SKIN",
    lines: ["Softens stubble in 30 seconds.", "Less drag, fewer nicks."],
    heroLabel: "[HERO ACTIVE %]",
  },
  gel: {
    name: "Shaving Gel", size: "50 g", qty: { premium: 1, starter: 1 }, image: "/kits/items/gel.webp", mrp: null, hero: null, slug: null,
    benefit: "SMOOTH GLIDE | SKIN PROTECTION | RICH LATHER", // CLAIM-REVIEW: "skin protection"
    lines: ["Lathers with a brush, glides without one.", "Clear cushion between blade and skin."],
    heroLabel: "[HERO ACTIVE %]",
  },
  balm: {
    name: "After Shave Balm", size: "100 g", qty: { premium: 1, starter: 1 }, image: "/kits/items/balm.webp", mrp: null, hero: null, slug: null,
    benefit: "SOOTHES | REPAIRS | HYDRATES", // CLAIM-REVIEW: "repairs" is printed on the pack; keep copy cosmetic
    lines: ["No-sting finish.", // CLAIM-REVIEW: absolute "no-sting"
      "Soothes, hydrates, feels light."],
    heroLabel: "[HERO ACTIVE %]",
  },
  pouch: {
    name: "Travel Pouch", size: "", qty: { premium: 1, starter: 1 }, image: "/kits/items/pouch.webp", gallery: false, mrp: null, hero: null, slug: null,
    benefit: "CARE | DRY | PACK",
    // NOTE: the brief said "Cabin-bag friendly". Razors and blades are not allowed in cabin bags, so the line is limited to liquids.
    lines: ["Canvas + vegan leather trim.", "Fits the whole kit. Liquids stay under 100 ml."],
    heroLabel: "Canvas + vegan leather trim",
  },
  card: {
    name: "How-to-Shave Card", size: "", qty: { premium: 1, starter: 1 }, image: "/kits/items/card.svg", gallery: false, mrp: null, hero: null, slug: null,
    benefit: "", lines: [], heroLabel: "", noDescription: true,
  },
};
export const ITEM_ORDER = ["razor", "brush", "blades", "scrub", "oil", "gel", "balm", "pouch", "card"];

// ---- ritual steps (Premium has 7; Starter re-uses steps 3, 4, 6, 7 renumbered) ----
export const STEPS = {
  scrub: {
    id: "scrub", short: "Scrub", name: "Face Scrub", size: "100 g", items: ["scrub"], benefit: "DEEP CLEANSE | EXFOLIATES | REFRESHES", time: "1 min",
    what: ["Walnut granules and activated charcoal lift dirt and dead skin.", "Hairs stand up for a closer shave."],
    how: ["Wet your face.", "Massage a pea-size amount in small circles for 30–60 seconds.", "Rinse with lukewarm water.", "Avoid the eye area."],
  },
  oil: {
    id: "oil", short: "Pre-shave oil", name: "Pre-Shave Oil", size: "30 ml", items: ["oil"], benefit: "SOFTENS BEARD | REDUCES FRICTION | PREPS SKIN", time: "30 sec",
    what: ["A thin layer of oil softens stubble.", "It lets the blade glide."],
    how: ["On damp skin, warm 3–4 drops between your palms.", "Massage into the beard, against the grain.", "Leave for 30 seconds."],
  },
  lather: {
    id: "lather", short: "Lather", name: "Shaving Brush + Shaving Gel", size: "50 g", items: ["brush", "gel"], benefit: "SMOOTH GLIDE | SKIN PROTECTION | RICH LATHER", time: "1 min",
    what: ["The brush whips the gel into a cushioning lather.", "It also lifts every hair."],
    how: ["Soak the brush in warm water for 1 minute and shake it off.", "Put an almond-size amount of gel on the tips.", "Brush onto your face in small circles until you have a thick lather."],
  },
  shave: {
    id: "shave", short: "Shave", name: "Safety Razor + blades", size: "", items: ["razor", "blades"], benefit: "CLOSE SHAVE | LESS PULL | LESS WASTE", time: "3–5 min",
    what: ["One sharp double-edge blade gives a close shave.", "Less tugging than multi-blade cartridges."],
    how: ["Twist the knob to open the head and load one blade.", "Hold the razor at about 30°, with no pressure. Use short strokes with the grain.", "Rinse, re-lather, and do a second pass across the grain if you want it closer."],
    tip: "Change the blade every 4–6 shaves.",
  },
  rinse: {
    id: "rinse", short: "Rinse", name: "Rinse", size: "", items: [], benefit: "COLD WATER | PAT DRY", time: "30 sec",
    what: ["Cold water closes the routine.", "Patting keeps skin calm."],
    how: ["Rinse with cold water.", "Pat dry with a towel. Don't rub."],
  },
  balm: {
    id: "balm", short: "Balm", name: "After Shave Balm", size: "100 g", items: ["balm"], benefit: "SOOTHES | REPAIRS | HYDRATES", time: "30 sec", // CLAIM-REVIEW: "repairs"
    what: ["Calms freshly shaved skin.", "Locks in moisture, without the alcohol sting."], // CLAIM-REVIEW: "without the alcohol sting"
    how: ["Take a small amount.", "Warm it between your fingers.", "Press it into the shaved area."],
  },
  pack: {
    id: "pack", short: "Pack & go", name: "Pack & go: Travel Pouch", size: "", items: ["pouch"], benefit: "CARE | DRY | PACK", time: "1 min",
    what: ["A dry kit stays fresh.", "Everything lives in one pouch."],
    // NOTE: brief said "so the pouch is cabin-bag friendly" – changed because razors/blades can't go in cabin bags.
    how: ["Rinse the brush and shake it out, then let it dry bristles-down.", "Dry the razor.", "Pack everything in the Formula5 pouch.", "All liquids are 100 ml or less. Razor and blades go in checked bags."],
  },
};

export const RITUALS = {
  premium: ["scrub", "oil", "lather", "shave", "rinse", "balm", "pack"],
  starter: ["lather", "shave", "balm", "pack"],
};

// ---- compare table (Premium | Starter). true = ✓, false = dash, string = text ----
export const COMPARE = [
  { label: "Items", premium: "9", starter: "7" },
  { label: "Ritual steps", premium: "7", starter: "4" },
  { label: "Blades", premium: "20", starter: "10" },
  { label: "Face Scrub 100 g", premium: true, starter: false },
  { label: "Pre-Shave Oil 30 ml", premium: true, starter: false },
  { label: "Shaving Gel 50 g", premium: true, starter: true },
  { label: "After Shave Balm 100 g", premium: true, starter: true },
  { label: "Shaving brush", premium: true, starter: true },
  { label: "Safety razor", premium: true, starter: true },
  { label: "Travel pouch", premium: true, starter: true },
];

// ---- why a safety razor ----
// Fill the two numbers when the team has them; until then the card shows the plain line.
export const WHY = {
  perShaveKit: null,       // TODO: ₹ per shave with the kit blades (X)
  perShaveCartridge: null, // TODO: ₹ per shave with cartridges (Y)
  cards: [
    { title: "One blade, less irritation", text: "One sharp edge. Less tugging, fewer passes." },
    { title: "Pennies per shave", text: "Blades cost far less than cartridges." },
    { title: "Less plastic waste", text: "Swap a thin blade. Keep the razor for years." },
  ],
};

export const FAQ = [
  { q: "Is a safety razor safe for beginners?", a: "Yes, with the right technique. Use no pressure, a 30° angle and short strokes with the grain. The how-to card and the ritual steps show you how." },
  { q: "Which blades fit?", a: "The razor takes standard double-edge blades. Twenty (Premium) or ten (Starter) come in the kit." },
  { q: "How often should I change the blade?", a: "Every 4–6 shaves. Change it sooner if it starts to tug." },
  // TODO brand: confirm airline rules. Razors and loose blades are normally not allowed in cabin bags in India.
  { q: "Can I take the kit on a flight?", a: "Pack the razor and blades in checked baggage. Cabin bags don't allow them. The liquids are 100 ml or less, but check your airline's rules before you fly." },
  { q: "Is it good as a gift?", a: "Yes. Everything comes in one travel pouch with a how-to card, so it's ready to give." },
  { q: "What's the difference between Premium and Starter?", a: "Premium is the full 7-step ritual with 20 blades, Face Scrub and Pre-Shave Oil. Starter is the 4-step quick shave with 10 blades." },
  { q: "How do I clean and store the brush?", a: "Rinse it, shake it out and let it dry bristles-down. Store it dry in the pouch." },
];

export const UPSELL = "Running low later? Refill pack: 20 blades + gel + balm.";

// ---- photos ----
// The three kit photos per kit live in the database (products.images): box, ritual line-up / lifestyle, travel flat lay.
// Extra "angle" and styling shots below are appended after the product shots in each kit's gallery.
export const EXTRA_SHOTS = {
  premium: ["/kits/angle-top.webp", "/kits/angle-side.webp", "/kits/angle-open.webp"],
  starter: ["/kits/starter-cutout.webp", "/kits/angle-side.webp", "/kits/angle-open.webp"],
};
export const HERO_IMAGE = "/kits/premium-lineup.webp";

// How each photo sits inside the square gallery. Default = fill (cover). Tall / transparent product shots are shown whole on a white card.
const LIGHT = { fit: "contain", bg: "#fff" }, DARK = { fit: "contain", bg: "#0B0B0B" };
export const IMG_META = {
  "/kits/premium-lineup.webp": DARK, "/kits/starter-lifestyle.webp": DARK,
  "/kits/starter-cutout.webp": LIGHT, "/kits/angle-top.webp": LIGHT, "/kits/angle-side.webp": LIGHT, "/kits/angle-open.webp": LIGHT,
  "/kits/items/oil.webp": LIGHT, "/kits/items/razor.webp": LIGHT, "/kits/items/brush.webp": LIGHT, "/kits/items/balm.webp": LIGHT,
  "/kits/items/scrub.webp": LIGHT, "/kits/items/gel.webp": LIGHT, "/kits/items/blades.webp": LIGHT, "/kits/items/pouch.webp": LIGHT,
};
export const imgStyle = (src) => { const m = IMG_META[src]; return m ? { objectFit: m.fit, background: m.bg } : undefined; };
