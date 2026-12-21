// COD risk rules: PURE (no database, no network) so it can be unit tested.
// Each rule has a switch, its own limits and one action: "mark" (staff see "Call to check") or "token" (customer pays a small online token).
export const DEFAULT_RULES = {
  on: true,
  token_amount: 99,
  duplicate: { on: true, action: "mark", hours: 24 },                    // another live order from the same phone recently
  high_value: { on: true, action: "token", limit: 5000 },                // order total at or above this
  repeat_rto: { on: true, action: "token", min: 1 },                     // phone has refused or returned this many COD orders before
  new_high: { on: false, action: "mark", limit: 2500 },                  // first order from this phone and a high total
  bad_pin: { on: true, action: "mark", min_orders: 5, rate: 40 },        // PIN with at least this many COD orders and this % bad outcomes
};
export const RULE_LABELS = {
  duplicate: "Duplicate order (same phone within a few hours)",
  high_value: "High order value",
  repeat_rto: "Phone with earlier refused / returned COD orders",
  new_high: "New customer with a high order value",
  bad_pin: "PIN code with a poor COD record",
};

const N = (v, d = 0) => (v == null || v === "" || Number.isNaN(Number(v)) ? d : Number(v));
/** Merge saved rules over the defaults and clean the values. */
export function normalizeRules(saved) {
  const s = saved && typeof saved === "object" ? saved : {};
  const out = { on: s.on !== false, token_amount: Math.max(1, Math.round(N(s.token_amount, DEFAULT_RULES.token_amount))) };
  for (const k of Object.keys(RULE_LABELS)) {
    const d = DEFAULT_RULES[k], r = s[k] && typeof s[k] === "object" ? s[k] : {};
    out[k] = { ...d, ...r, on: r.on == null ? d.on : !!r.on, action: r.action === "token" || r.action === "mark" ? r.action : d.action };
    for (const f of Object.keys(d)) if (typeof d[f] === "number") out[k][f] = N(r[f], d[f]);
  }
  return out;
}

/**
 * order:   { total, plan }                 plan = "online" | "p1" | "p2" | "full"
 * history: { sameLive: n of this phone's live orders inside the duplicate window, rto: n of earlier refused/returned COD orders,
 *            priorOrders: n of this phone's earlier completed orders, pin: { orders, bad } for this PIN }
 * Returns { flags: [codes], mark, token }. Online orders are never checked. A token is only ever asked on "full" (pay everything on delivery).
 */
export function evaluateRisk(rawRules, order, history = {}) {
  const rules = normalizeRules(rawRules), none = { flags: [], mark: false, token: 0 };
  if (!rules.on || !order || order.plan === "online") return none;
  const h = { sameLive: 0, rto: 0, priorOrders: 0, pin: { orders: 0, bad: 0 }, ...history }, total = N(order.total);
  const hits = [];
  if (rules.duplicate.on && h.sameLive >= 1) hits.push("duplicate");
  if (rules.high_value.on && total >= rules.high_value.limit) hits.push("high_value");
  if (rules.repeat_rto.on && h.rto >= Math.max(1, rules.repeat_rto.min)) hits.push("repeat_rto");
  if (rules.new_high.on && h.priorOrders === 0 && total >= rules.new_high.limit) hits.push("new_high");
  const po = h.pin || {}; if (rules.bad_pin.on && N(po.orders) >= rules.bad_pin.min_orders && (N(po.bad) * 100) / Math.max(1, N(po.orders)) >= rules.bad_pin.rate) hits.push("bad_pin");
  const mark = hits.some((k) => rules[k].action === "mark" || rules[k].action === "token"); // a token rule also flags the order for staff
  const wantsToken = hits.some((k) => rules[k].action === "token");
  const token = wantsToken && order.plan === "full" ? Math.min(rules.token_amount, Math.max(0, Math.round(total))) : 0;
  return { flags: hits, mark, token };
}

/** The only sentence a customer ever sees about a token. No mention of risk or reasons. */
export const tokenMessage = (amount) => `Please pay ₹${amount} now to confirm your COD order; it is deducted from your total.`;
