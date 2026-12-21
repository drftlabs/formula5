import test from "node:test";
import assert from "node:assert/strict";
import { parseIds, detectIntent, matchProducts, answer, orderAnswer } from "../lib/support.js";

const products = [
  { name: "Soft Heels", slug: "soft-heels", subtitle: "Heel and foot cream", description: "A rich cream for dry heels.", how_to_use: "Apply to clean heels at night.", careful: "Do not use on broken skin.", top_ingredients: ["Glycerin", "Shea"], net_quantity: "100 g", packs: [{ n: 1, price: 395, mrp: 445 }, { n: 3, price: 1005, mrp: 1335 }], sizes: { 1: 5, 3: 0 } },
  { name: "Soft Pits", slug: "soft-pits", subtitle: "Underarm softening cream", description: "Softens underarms.", packs: [{ n: 1, price: 445 }], sizes: { 1: 2 } },
  { name: "Chafe Off", slug: "chafe-off", subtitle: "Anti-chafe lotion", description: "Less rubbing.", packs: [{ n: 1, price: 495, mrp: 555 }], sizes: { 1: 0 } },
];
const settings = { free_shipping_min: 999, shipping_fee: 49, cod_fee: 99, delivery_days: "3–5 business days", dispatch_days: "1–2 business days", refund_days: 7, cod_enabled: true, p1_pct: 5, p1_save: 99, p1_waive_cod: true, p1_free_ship: true, cod_full_enabled: true, ticker: ["Pick a pack of 3 and save 15%"] };
const ctx = { settings, products };

test("ids parsing", () => {
  assert.deepEqual(parseIds("my order om 1001 email A@B.com"), { order: "OM-1001", email: "a@b.com", phone: "" });
  assert.equal(parseIds("call 98765 43210 or 9876543210").phone, "9876543210");
  assert.equal(parseIds("OM-1001 phone +91 9876543210").phone, "9876543210");
  assert.equal(parseIds("hello").order, "");
});
test("intents", () => {
  const c = { "where is my order": "track", "i want to cancel": "cancel", "refund please": "refund", "do you do cash on delivery": "cod", "how long does delivery take": "delivery", "any coupon code": "coupon", "thanks a lot": "thanks", "hello": "greeting", "talk to a person": "human", "asdf qwer": "none" };
  for (const [t, i] of Object.entries(c)) assert.equal(detectIntent(t), i, t);
});
test("product matching: exact wins and two matches ask", () => {
  assert.equal(matchProducts("tell me about soft heels", products).length, 1);
  assert.deepEqual(matchProducts("is the chafe lotion good", products).map((p) => p.slug), ["chafe-off"]);
});
test("one product: answers from its own data", () => {
  assert.match(answer("how do i use soft heels", ctx).text, /clean heels at night/);
  assert.match(answer("price of soft heels", ctx).text, /₹395/);
  assert.match(answer("is soft heels in stock", ctx).text, /pack of 1/);
  assert.match(answer("ingredients in soft heels", ctx).text, /Glycerin/);
});
test("two products matching: asks which one", () => {
  const r = answer("soft pits or soft heels, which is better", ctx); assert.equal(r.ask, "products"); assert.ok(r.chips.includes("Soft Heels"));
});
test("tracking asks for ids, then looks up", () => {
  assert.match(answer("where is my order", ctx).text, /order number/);
  assert.equal(answer("where is my order", { ...ctx, signedIn: true }).action.type, "latest");
  assert.deepEqual(answer("OM-1001 a@b.com", ctx).action, { type: "lookup", order: "OM-1001", email: "a@b.com", phone: "" });
  assert.match(answer("track OM-1001", ctx).text, /email or mobile/);
});
test("policy answers come from settings", () => {
  assert.match(answer("how long is delivery", ctx).text, /3–5 business days/);
  assert.match(answer("how long is delivery", ctx).text, /₹999/);
  assert.match(answer("refund", ctx).text, /7 business days/);
  assert.match(answer("do you do cod", ctx).text, /5% paid now/);
  assert.match(answer("do you do cod", ctx).text, /₹99 COD charge/);
  assert.match(answer("any offer", ctx).text, /pack of 3/);
  assert.match(answer("can i return it", ctx).text, /do not offer returns/);
});
test("COD answer follows the live settings", () => {
  assert.doesNotMatch(answer("cod", { ...ctx, settings: { ...settings, cod_enabled: false } }).text, /everything on delivery/);
  assert.doesNotMatch(answer("cod", { ...ctx, settings: { ...settings, p1_pct: 0 } }).text, /paid now/);
});
test("unknown questions hand off to the team", () => { const r = answer("what is the meaning of life", ctx); assert.equal(r.action.type, "unknown"); assert.ok(r.chips.includes("Send to the team")); });
test("order answers hold no personal data", () => {
  const o = { order_number: "OM-1001", status: "shipped", courier: "Delhivery", email: "a@b.com", phone: "9876543210", shipping_address: { line1: "12 Main Road", pin: "110001" } };
  const r = orderAnswer([o], { email: "a@b.com" }); const s = JSON.stringify(r.text);
  for (const bad of ["a@b.com", "9876543210", "Main Road", "110001"]) assert.ok(!s.includes(bad), bad);
  assert.match(r.text, /on its way/); assert.match(r.links[0].href, /\/track\?order=OM-1001&email=a%40b.com/);
  assert.doesNotMatch(orderAnswer([o]).links[0].href, /email=/);
  assert.match(orderAnswer([]).text, /could not find/);
});
