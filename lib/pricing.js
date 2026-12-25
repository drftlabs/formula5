// ONE place that decides what a customer pays. Used by the browser (to show totals) and by the server (to charge).
// Plans: "online" (full payment on Razorpay), "p1" / "p2" (COD with part payment now), "full" (everything on delivery).
// cfg comes from shippingCfg(settings). `discount` = { type: 'percent'|'flat', value, min_order } or null.
// Invariant: subtotal - discount + shipping + codCharge === total, where discount = coupon + plan saving.
const N = (v) => Number(v) || 0;
export const PLANS = ["online", "p1", "p2", "full"];

export function priceOrder({ subtotal, plan, method, cfg, discount = null, comboOff = 0, token = 0 }) {
  plan = PLANS.includes(plan) ? plan : method === "cod" ? "full" : "online";
  let coupon = 0;
  const base = Math.max(0, subtotal - N(comboOff)); // combo savings come off first; a code applies to what is left
  if (discount && base >= N(discount.min_order)) coupon = discount.type === "percent" ? Math.floor((base * N(discount.value)) / 100) : Math.min(N(discount.value), base);
  coupon += N(comboOff);
  const after = Math.max(0, subtotal - coupon);
  const minShip = after >= N(cfg.min) ? 0 : N(cfg.fee);
  const out = (o) => ({ plan, method: plan === "online" ? "online" : "cod", subtotal, couponDiscount: coupon, planSaving: o.save, discount: coupon + o.save, shipping: o.shipping, codCharge: o.codCharge, total: o.total, payNow: o.payNow, due: o.total - o.payNow, token: o.token || 0 });

  if (plan === "online") {
    const od = cfg.online || {};
    let save = 0;
    if (od.type === "percent") { save = Math.floor((after * N(od.value)) / 100); if (N(od.cap) > 0) save = Math.min(save, N(od.cap)); }
    else if (od.type === "flat") save = N(od.value);
    save = Math.min(save, after);
    const shipping = od.shipMode === "free" ? 0 : od.shipMode === "paid" ? N(cfg.fee) : minShip;
    const total = after - save + shipping;
    return out({ save, shipping, codCharge: 0, total, payNow: total });
  }
  if (plan === "full") {
    const codCharge = N(cfg.codFee), total = after + minShip + codCharge;
    const tk = Math.min(Math.max(0, Math.round(N(token))), total);
    return out({ save: 0, shipping: minShip, codCharge, total, payNow: tk, token: tk });
  }
  const slot = (cfg.plans || {})[plan] || { pct: 0, save: 0, freeShip: false, waiveCod: false };
  const save = Math.min(N(slot.save), after), a2 = after - save;
  const shipping = slot.freeShip ? 0 : minShip, codCharge = slot.waiveCod ? 0 : N(cfg.codFee), total = a2 + shipping + codCharge;
  const payNow = N(slot.pct) > 0 ? Math.min(total, Math.max(1, Math.ceil((a2 * N(slot.pct)) / 100))) : 0;
  return out({ save, shipping, codCharge, total, payNow });
}

/** Which plans the customer may pick: online always (when Razorpay is set), part-pay slots with pct > 0, and pay-everything-on-delivery if switched on. */
export function availablePlans(cfg, { onlineReady = true } = {}) {
  const p = [];
  if (onlineReady) p.push("online");
  if (cfg.codEnabled) {
    if (N(cfg.plans?.p1?.pct) > 0) p.push("p1");
    if (N(cfg.plans?.p2?.pct) > 0) p.push("p2");
    if (cfg.codFullEnabled) p.push("full");
  }
  return p;
}

const nums = (t) => (String(t || "").match(/\d+/g) || []).map(Number);
const yes = (v, d) => (v == null || v === "" ? d : v === true || v === "true");
export const shippingCfg = (s) => {
  const slot = (k, legacyPct) => ({ pct: Math.min(100, Math.max(0, s[k + "_pct"] == null || s[k + "_pct"] === "" ? legacyPct : N(s[k + "_pct"]))), save: Math.max(0, N(s[k + "_save"])), freeShip: yes(s[k + "_free_ship"], false), waiveCod: yes(s[k + "_waive_cod"], false) });
  return {
    returnDays: Number(s.return_days) || 7, exchangeDays: Number(s.exchange_days) || 7,
    etaMin: nums(s.delivery_days)[0] || 3, etaMax: nums(s.delivery_days)[1] || nums(s.delivery_days)[0] || 4,
    min: Number(s.free_shipping_min), fee: Number(s.shipping_fee),
    codEnabled: s.cod_enabled !== false && s.cod_enabled !== "false",
    codFullEnabled: yes(s.cod_full_enabled, true),
    codFee: s.cod_fee == null || s.cod_fee === "" ? 90 : Number(s.cod_fee),
    online: { type: ["percent", "flat"].includes(s.online_disc_type) ? s.online_disc_type : "none", value: N(s.online_disc_value), cap: N(s.online_disc_cap), shipMode: ["free", "paid"].includes(s.online_ship_mode) ? s.online_ship_mode : "min" },
    plans: { p1: slot("p1", N(s.cod_prepaid_pct)), p2: slot("p2", 0) },
  };
};

// Validate a discount row against the subtotal. Returns { ok, rule?, error? }.
export function checkDiscount(d, subtotal) {
  if (!d || !d.active) return { ok: false, error: "That code isn't valid." };
  if (d.expires_at && new Date(d.expires_at) < new Date()) return { ok: false, error: "That code has expired." };
  if (d.max_uses != null && d.used >= d.max_uses) return { ok: false, error: "That code has been fully used." };
  if (subtotal < (d.min_order || 0)) return { ok: false, error: `Add items worth ₹${Number(d.min_order).toLocaleString("en-IN")} to use this code.` };
  return { ok: true, rule: { code: d.code, type: d.type, value: d.value, min_order: d.min_order } };
}
