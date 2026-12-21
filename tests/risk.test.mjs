import test from "node:test";
import assert from "node:assert/strict";
import { evaluateRisk, normalizeRules, tokenMessage } from "../lib/risk.js";

const base = { total: 800, plan: "full" };
test("clean order: no flags", () => assert.deepEqual(evaluateRisk({}, base, {}), { flags: [], mark: false, token: 0 }));
test("online orders are never checked", () => assert.equal(evaluateRisk({}, { total: 9000, plan: "online" }, { rto: 5 }).flags.length, 0));
test("duplicate marks the order, no token", () => { const r = evaluateRisk({}, base, { sameLive: 1 }); assert.deepEqual(r.flags, ["duplicate"]); assert.equal(r.mark, true); assert.equal(r.token, 0); });
test("high value asks a token on full COD", () => { const r = evaluateRisk({}, { total: 5200, plan: "full" }, {}); assert.deepEqual(r.flags, ["high_value"]); assert.equal(r.token, 99); assert.equal(r.mark, true); });
test("part-pay plans never get a token", () => { for (const plan of ["p1", "p2"]) assert.equal(evaluateRisk({}, { total: 9000, plan }, { rto: 3 }).token, 0); });
test("part-pay plans can still be marked", () => assert.equal(evaluateRisk({}, { total: 9000, plan: "p1" }, {}).mark, true));
test("repeat RTO phone asks a token", () => assert.equal(evaluateRisk({}, base, { rto: 1 }).token, 99));
test("new customer rule is off by default and works when on", () => {
  assert.equal(evaluateRisk({}, { total: 3000, plan: "full" }, { priorOrders: 0 }).flags.length, 0);
  assert.deepEqual(evaluateRisk({ new_high: { on: true, limit: 2500 } }, { total: 3000, plan: "full" }, { priorOrders: 0 }).flags, ["new_high"]);
});
test("bad PIN needs enough orders and a high rate", () => {
  assert.equal(evaluateRisk({}, base, { pin: { orders: 4, bad: 4 } }).flags.length, 0);
  assert.deepEqual(evaluateRisk({}, base, { pin: { orders: 10, bad: 5 } }).flags, ["bad_pin"]);
  assert.equal(evaluateRisk({}, base, { pin: { orders: 10, bad: 3 } }).flags.length, 0);
});
test("master switch and per-rule switch", () => {
  assert.equal(evaluateRisk({ on: false }, { total: 9000, plan: "full" }, {}).flags.length, 0);
  assert.equal(evaluateRisk({ high_value: { on: false } }, { total: 9000, plan: "full" }, {}).flags.length, 0);
});
test("token never exceeds the order total and uses the saved amount", () => {
  assert.equal(evaluateRisk({ token_amount: 150, high_value: { limit: 100 } }, { total: 120, plan: "full" }, {}).token, 120);
  assert.equal(evaluateRisk({ token_amount: 150 }, { total: 6000, plan: "full" }, {}).token, 150);
});
test("junk saved rules fall back to defaults", () => { const r = normalizeRules({ token_amount: "x", high_value: { limit: "abc", action: "boom" } }); assert.equal(r.token_amount, 99); assert.equal(r.high_value.limit, 5000); assert.equal(r.high_value.action, "token"); });
test("customer wording has no risk language", () => { const m = tokenMessage(99); assert.match(m, /₹99/); assert.doesNotMatch(m, /risk|reason|suspicious/i); });
