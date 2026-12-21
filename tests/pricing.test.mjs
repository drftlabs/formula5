import test from "node:test";
import assert from "node:assert/strict";
import { priceOrder, shippingCfg, availablePlans } from "../lib/pricing.js";

const cfg = shippingCfg({ free_shipping_min: 999, shipping_fee: 60, cod_fee: 99, cod_enabled: true,
  online_disc_type: "percent", online_disc_value: 10, online_disc_cap: 100, online_ship_mode: "min",
  p1_pct: 5, p1_save: 99, p1_free_ship: true, p1_waive_cod: true, p2_pct: 10, p2_save: 200, p2_free_ship: true, p2_waive_cod: false });
const check = (p) => assert.equal(p.subtotal - p.discount + p.shipping + p.codCharge, p.total);

test("online: percent saving is capped and the invariant holds", () => {
  const p = priceOrder({ subtotal: 2000, plan: "online", cfg }); assert.equal(p.planSaving, 100); assert.equal(p.shipping, 0); assert.equal(p.total, 1900); assert.equal(p.payNow, 1900); check(p);
});
test("online: shipping below the free minimum", () => {
  const p = priceOrder({ subtotal: 495, plan: "online", cfg }); assert.equal(p.shipping, 60); assert.equal(p.planSaving, 49); check(p);
});
test("online shipping modes free / paid", () => {
  assert.equal(priceOrder({ subtotal: 100, plan: "online", cfg: { ...cfg, online: { ...cfg.online, shipMode: "free" } } }).shipping, 0);
  assert.equal(priceOrder({ subtotal: 5000, plan: "online", cfg: { ...cfg, online: { ...cfg.online, shipMode: "paid" } } }).shipping, 60);
});
test("coupon + plan saving are summed in discount", () => {
  const p = priceOrder({ subtotal: 1000, plan: "p1", cfg, discount: { type: "flat", value: 100, min_order: 0 } }); assert.equal(p.couponDiscount, 100); assert.equal(p.planSaving, 99); assert.equal(p.discount, 199); check(p);
});
test("p1: pays 5% now, COD charge waived, free delivery", () => {
  const p = priceOrder({ subtotal: 1000, plan: "p1", cfg }); assert.equal(p.codCharge, 0); assert.equal(p.shipping, 0); assert.equal(p.payNow, Math.ceil(901 * 0.05)); assert.equal(p.due, p.total - p.payNow); check(p);
});
test("p2: COD charge kept when not waived", () => {
  const p = priceOrder({ subtotal: 1000, plan: "p2", cfg }); assert.equal(p.codCharge, 99); assert.equal(p.planSaving, 200); check(p);
});
test("full COD: nothing paid now, COD charge plus shipping", () => {
  const p = priceOrder({ subtotal: 500, plan: "full", cfg }); assert.equal(p.payNow, 0); assert.equal(p.codCharge, 99); assert.equal(p.shipping, 60); assert.equal(p.due, p.total); check(p);
});
test("full COD with a token: token is deducted from what is due", () => {
  const p = priceOrder({ subtotal: 5000, plan: "full", cfg, token: 99 }); assert.equal(p.payNow, 99); assert.equal(p.token, 99); assert.equal(p.due, p.total - 99); check(p);
});
test("part-pay plans never carry a token", () => {
  const p = priceOrder({ subtotal: 5000, plan: "p1", cfg, token: 99 }); assert.equal(p.token, 0);
});
test("old method names still work", () => {
  assert.equal(priceOrder({ subtotal: 500, method: "cod", cfg }).plan, "full"); assert.equal(priceOrder({ subtotal: 500, method: "online", cfg }).plan, "online");
});
test("plans with 0% are hidden", () => {
  const c = shippingCfg({ cod_enabled: true, p1_pct: 0, p2_pct: 10 }); assert.deepEqual(availablePlans(c), ["online", "p2", "full"]);
  assert.deepEqual(availablePlans({ ...c, codFullEnabled: false }), ["online", "p2"]);
});
