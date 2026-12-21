import crypto from "crypto";
import { evaluateRisk, normalizeRules } from "./risk";

// Server-side helpers for the COD risk rules. Anything that fails here returns "no flags": checkout is never blocked.
const last10 = (p) => String(p || "").replace(/\D/g, "").slice(-10);

export async function getRules(sb) {
  try { const { data } = await sb.from("risk_rules").select("rules").eq("id", 1).maybeSingle(); return normalizeRules(data?.rules); } catch { return normalizeRules({}); }
}

export async function loadHistory(sb, { phone, pin }, rules) {
  const h = { sameLive: 0, rto: 0, priorOrders: 0, pin: { orders: 0, bad: 0 } }, ph = last10(phone);
  try {
    if (ph.length === 10) {
      const since = new Date(Date.now() - Math.max(1, rules.duplicate.hours) * 3600e3).toISOString();
      const [a, b, c] = await Promise.all([
        sb.from("orders").select("id", { count: "exact", head: true }).like("phone", "%" + ph).not("status", "in", "(pending_payment,cancelled)").gte("created_at", since),
        sb.from("orders").select("id", { count: "exact", head: true }).like("phone", "%" + ph).eq("payment_method", "cod").in("status", ["cancelled", "refunded"]).not("shipped_at", "is", null),
        sb.from("orders").select("id", { count: "exact", head: true }).like("phone", "%" + ph).in("status", ["paid", "processing", "shipped", "delivered"]),
      ]);
      h.sameLive = a.count || 0; h.rto = b.count || 0; h.priorOrders = c.count || 0;
    }
    if (/^\d{6}$/.test(pin || "")) {
      const { data } = await sb.from("orders").select("status,shipped_at").eq("payment_method", "cod").eq("shipping_address->>pin", pin).neq("status", "pending_payment").limit(500);
      h.pin.orders = (data || []).length; h.pin.bad = (data || []).filter((o) => ["cancelled", "refunded"].includes(o.status) && o.shipped_at).length;
    }
  } catch (e) { console.error("[risk history]", e?.message); }
  return h;
}

/** order = { total, plan, phone, pin } -> { flags, mark, token } */
export async function assess(sb, order) {
  try {
    const rules = await getRules(sb);
    if (!rules.on || order.plan === "online") return { flags: [], mark: false, token: 0 };
    return evaluateRisk(rules, order, await loadHistory(sb, order, rules));
  } catch (e) { console.error("[risk]", e?.message); return { flags: [], mark: false, token: 0 }; }
}

// Salted hash of the caller's IP. If RISK_IP_SALT is not set nothing is stored. The raw address is never kept.
export function ipHash(req) {
  const salt = process.env.RISK_IP_SALT; if (!salt) return null;
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim(); if (!ip) return null;
  return crypto.createHash("sha256").update(salt + ":" + ip).digest("hex").slice(0, 40);
}

export async function saveRisk(sb, orderId, r, hash) {
  try { if (!r.flags.length && !r.token && !hash) return; await sb.from("order_risk").upsert({ order_id: orderId, flags: r.flags, marked: !!r.mark, token: r.token || 0, ip_hash: hash }); } catch (e) { console.error("[risk save]", e?.message); }
}
