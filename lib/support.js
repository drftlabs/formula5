// Contact-page support bot: rule-based and PURE (no database, no network, no AI service).
// Answers come only from the settings and product rows it is given. Order lookups are done by the API route; this module only
// asks for them (action: "lookup") and words the result without ever including address, phone or email.
import { shippingCfg } from "./pricing.js";

const inr = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");
const norm = (t) => String(t || "").toLowerCase().replace(/[^a-z0-9₹@.\-\s]/g, " ").replace(/\s+/g, " ").trim();
export const HUMAN = "Send to the team";

/** Pull ids out of free text: order number (OM-1001), email, 10-digit mobile. */
export function parseIds(text) {
  const t = String(text || "");
  const order = (t.match(/\bOM[-\s]?(\d{3,8})\b/i) || [])[1];
  const email = (t.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/) || [])[0];
  const digits = t.replace(/OM[-\s]?\d+/gi, " ").match(/(?:\+?91[\s-]?)?([6-9]\d{9})\b/);
  return { order: order ? "OM-" + order : "", email: email ? email.toLowerCase() : "", phone: digits ? digits[1] : "" };
}

const RULES = [
  ["human", /\b(talk|speak|chat) (to|with) (a |the )?(person|human|team|someone|agent)|real person|human|call me|customer care|support team|complaint/],
  ["thanks", /\b(thanks|thank you|thx|ty|shukriya|dhanyavad)\b/],
  ["greeting", /^(hi|hii+|hello|hey|namaste|good (morning|afternoon|evening))\b/],
  ["track", /\b(track|tracking|where is my|where's my|order status|status of|my order|shipped|dispatch(ed)?|awb|courier)\b/],
  ["cancel", /\bcancel/],
  ["refund", /\brefund|money back|paisa wapas/],
  ["returns", /\breturn|exchange|replace|swap|wrong item|damaged/],
  ["cod", /\bcod\b|cash on delivery|pay on delivery|payment|pay online|upi|card|netbanking|part pay|advance|token/],
  ["delivery", /\bdeliver|shipping|ship to|how long|how many days|when will|eta|charges|free shipping|pin ?code/],
  ["coupon", /\bcoupon|promo|discount|offer|code|deal|save|15%/],
  ["sizing", /\bsize|pack of|packs|how much|quantity|ml\b|grams?\b|\bg\b|how many/],
];
export function detectIntent(text) {
  const t = norm(text); if (!t) return "none";
  for (const [k, re] of RULES) if (re.test(t)) return k;
  return "none";
}

/** Products named in the text. Matches whole product names or slugs first, then distinctive words. */
export function matchProducts(text, products) {
  const t = " " + norm(text) + " ";
  const exact = products.filter((p) => t.includes(" " + norm(p.name) + " ") || t.includes(" " + String(p.slug).replace(/-/g, " ") + " "));
  if (exact.length) {
    return exact.filter((p) => !exact.some((q) => q !== p && q.name.length > p.name.length && norm(q.name).includes(norm(p.name)))); // a longer name that contains this one wins
  }
  const STOP = new Set(["off", "oil", "the", "and", "for", "soft", "my", "of", "a", "is", "it", "to", "in", "do", "does", "this", "that", "mask", "cream"]);
  const words = new Set(norm(text).split(" ").filter((w) => w.length > 2 && !STOP.has(w)));
  return products.filter((p) => norm(p.name).split(" ").some((w) => words.has(w)));
}

const packsOf = (p) => (Array.isArray(p.packs) && p.packs.length ? p.packs : [{ n: 1, price: p.price, mrp: p.compare_price }]).filter((k) => k && Number(k.price) > 0);
const inStock = (p, n) => (Number(p.sizes?.[String(n)]) || 0) > 0;

function productAnswer(p, text) {
  const t = norm(text), pk = packsOf(p), one = pk.find((k) => String(k.n) === "1") || pk[0];
  const link = [{ label: `Open ${p.name}`, href: `/products/${p.slug}` }];
  const lines = [];
  if (/(use|apply|how)/.test(t) && p.how_to_use) lines.push(`How to use ${p.name}: ${p.how_to_use}`);
  else if (/(careful|safe|sensitive|allerg|pregnan|patch|side effect|irritat|warning)/.test(t) && p.careful) lines.push(`Careful with ${p.name}: ${p.careful}`);
  else if (/(ingredient|contain|made of|made with|what is in)/.test(t)) lines.push(`${p.name}: ${(p.top_ingredients || []).length ? "key ingredients are " + p.top_ingredients.join(", ") + ". " : ""}${p.ingredients_raw ? "Full list: " + p.ingredients_raw : "The full list is on the pack."}`);
  else if (/(price|cost|how much|mrp|rs|rupee|₹)/.test(t)) lines.push(`${p.name} is ${inr(one.price)}${one.mrp && one.mrp > one.price ? ` (MRP ${inr(one.mrp)})` : ""} for a pack of ${one.n}. ${pk.length > 1 ? "Bigger packs cost less per piece: " + pk.map((k) => `pack of ${k.n} ${inr(k.price)}`).join(", ") + "." : ""}`);
  else if (/(stock|available|left|sold out)/.test(t)) lines.push(pk.some((k) => inStock(p, k.n)) ? `${p.name} is in stock: ${pk.filter((k) => inStock(p, k.n)).map((k) => "pack of " + k.n).join(", ")}.` : `${p.name} is sold out right now.`);
  else lines.push(`${p.name}${p.subtitle ? " is a " + p.subtitle.toLowerCase().replace(/\.$/, "") : ""}. ${p.description || ""}`.trim());
  if (p.net_quantity && /(size|quantity|ml|gram|net|how much is in)/.test(t)) lines.push(`Net quantity: ${p.net_quantity}.`);
  return { text: lines.join(" ").replace(/\s+/g, " ").trim(), links: link, chips: ["How to use it", "Price", "Talk to a person"] };
}

/**
 * ctx = { settings, products, signedIn }  ->  { text, chips, links, action?, ask? }
 * action: { type: "lookup", order, email, phone } (the route does the lookup) or { type: "latest" } for signed-in customers.
 * ask: "products" when two products match and the customer must pick one.
 */
export function answer(text, ctx) {
  const { settings = {}, products = [], signedIn = false } = ctx || {};
  const cfg = shippingCfg(settings), ids = parseIds(text), intent = detectIntent(text);
  const matches = matchProducts(text, products);
  const talk = { label: "Contact page", href: "/contact" };

  if (intent === "human") return { text: "Happy to pass this to the team. Tap the button below, fill in your details and we will reply by email.", chips: [HUMAN], action: { type: "human" } };
  if (intent === "thanks") return { text: "Anytime. Anything else bugging you?", chips: ["Track my order", "Delivery time", "Pack prices"] };
  if (intent === "greeting" && !matches.length) return { text: "Hi. What is bugging you? I can track an order, explain delivery, payment and refunds, or tell you about a product.", chips: ["Track my order", "Delivery time", "Cash on delivery", "Refunds"] };

  if (ids.order && (ids.email || ids.phone)) return { text: "Checking that now.", action: { type: "lookup", order: ids.order, email: ids.email, phone: ids.phone } };
  if (intent === "track" || ids.order) {
    if (signedIn && !ids.order) return { text: "Looking up your latest orders.", action: { type: "latest" } };
    return { text: ids.order ? `Got order ${ids.order}. Please also send the email or mobile number you used on the order.` : "Sure. Send me your order number (like OM-1001) and the email or mobile number used on the order.", chips: signedIn ? ["Track my latest orders"] : [] };
  }

  if (matches.length > 1 && !(/\b(delivery|refund|cancel|cod)\b/.test(norm(text)))) {
    return { text: "Which one do you mean?", chips: matches.slice(0, 4).map((p) => p.name), ask: "products" };
  }
  if (matches.length === 1 && intent !== "cod" && intent !== "delivery" && intent !== "refund" && intent !== "cancel") {
    const a = productAnswer(matches[0], text);
    if (a.text) return a;
  }

  if (intent === "delivery") {
    const free = Number(cfg.min) > 0 ? `Shipping is ${inr(settings.shipping_fee)} and free on orders above ${inr(cfg.min)}.` : `Shipping is ${inr(settings.shipping_fee)}.`;
    return { text: `We dispatch in ${settings.dispatch_days || "1 to 2 business days"} and delivery takes about ${settings.delivery_days || "3 to 5 business days"}. ${free} Cash on delivery adds a ${inr(cfg.codFee)} COD charge unless your payment option waives it.`, chips: ["Cash on delivery", "Track my order"], links: [{ label: "Shipping policy", href: "/policies/shipping" }] };
  }
  if (intent === "returns") return { text: "We do not offer returns or exchanges. If something arrived damaged or wrong, tell us the order number and we will sort it out.", chips: [HUMAN, "Refunds"], links: [{ label: "Refund and cancellation policy", href: "/policies/refund" }] };
  if (intent === "refund") return { text: `Refunds are processed within ${settings.refund_days || 7} business days of approval, back to the original payment method.`, chips: ["Cancel an order", HUMAN], links: [{ label: "Refund and cancellation policy", href: "/policies/refund" }] };
  if (intent === "cancel") return { text: "You can cancel an order before it ships. Send us the order number through the team form and we will take care of it. Once it has shipped it cannot be cancelled.", chips: [HUMAN, "Refunds"], links: [{ label: "Refund and cancellation policy", href: "/policies/refund" }] };
  if (intent === "cod") {
    const parts = [];
    if (cfg.online.type === "percent") parts.push(`Pay online and save ${cfg.online.value}%${cfg.online.cap ? ` (up to ${inr(cfg.online.cap)})` : ""}.`);
    else if (cfg.online.type === "flat") parts.push(`Pay online and save ${inr(cfg.online.value)}.`);
    else parts.push("You can pay online with UPI, cards, netbanking or wallets.");
    if (cfg.codEnabled) {
      for (const k of ["p1", "p2"]) { const s = cfg.plans[k]; if (s.pct > 0) parts.push(`Cash on delivery with ${s.pct}% paid now${s.save ? ` saves ${inr(s.save)}` : ""}${s.freeShip ? ", with free delivery" : ""}${s.waiveCod ? " and no COD charge" : ""}; the rest is paid on delivery.`); }
      if (cfg.codFullEnabled) parts.push(`You can also pay everything on delivery: a ${inr(cfg.codFee)} COD charge applies and we confirm your number on WhatsApp first. For some orders we may ask for a small online amount that is deducted from your total.`);
    } else parts.push("Cash on delivery is not available right now.");
    return { text: parts.join(" "), chips: ["Delivery time", "Pack prices"] };
  }
  if (intent === "coupon") {
    const line = Array.isArray(settings.ticker) && settings.ticker[0] ? `Right now: ${settings.ticker[0]}. ` : "";
    return { text: `${line}If you have a code, type it in the Discount code box on the checkout page and tap Apply.`, chips: ["Pack prices", "Cash on delivery"] };
  }
  if (intent === "sizing") {
    const sample = products.find((p) => packsOf(p).length > 1);
    return { text: "Every product comes as a pack of 1, 2 or 3, and bigger packs cost less per piece. The net quantity is on each product page" + (sample ? `, for example ${sample.name} is ${sample.net_quantity || "listed on its page"}.` : "."), chips: ["Cash on delivery", "Delivery time"] };
  }
  return { text: "I am not sure about that one. I can help with orders, delivery, payment, refunds and products. For anything else, the team will reply by email.", chips: [HUMAN, "Track my order", "Delivery time"], action: { type: "unknown" } };
}

/** Words an order lookup result. Only status, items and a tracking link: never address, phone or email. */
export function orderAnswer(orders, { email = "" } = {}) {
  if (!orders || !orders.length) return { text: "I could not find an order with those details. Check the order number and the email or mobile you used, or send it to the team.", chips: [HUMAN] };
  const STATUS = { paid: "confirmed and being packed", processing: "being packed", shipped: "on its way", delivered: "delivered", cancelled: "cancelled", refunded: "refunded" };
  const lines = orders.slice(0, 3).map((o) => `${o.order_number}: ${STATUS[o.status] || o.status}${o.courier ? ", with " + o.courier : ""}.`);
  const o = orders[0];
  return { text: lines.join(" "), links: [{ label: "Open tracking page", href: `/track?order=${encodeURIComponent(o.order_number)}${email ? `&email=${encodeURIComponent(email)}` : ""}` }], chips: ["Delivery time", HUMAN] };
}
