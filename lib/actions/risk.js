"use server";
import { revalidatePath } from "next/cache";
import { serviceClient } from "../supabase/server";
import { normalizeRules, evaluateRisk } from "../risk";
import { guard } from "../admin";

const db = () => serviceClient();

export async function saveRiskRules(v) {
  { const g = await guard("settings"); if (g) return g; }
  const rules = normalizeRules(v);
  const { error } = await db().from("risk_rules").upsert({ id: 1, rules, updated_at: new Date().toISOString() });
  if (error) return { error: error.code === "42P01" ? "Run supabase/migration_12.sql in Supabase first." : error.message };
  revalidatePath("/admin/risk"); return { ok: true, rules };
}

/** "Test now": runs the rules you have on screen against a made-up order. Nothing is saved. */
export async function testRiskRules(rules, order, history) {
  { const g = await guard("settings"); if (g) return g; }
  return { ok: true, result: evaluateRisk(rules, { total: Number(order?.total) || 0, plan: order?.plan }, {
    sameLive: Number(history?.sameLive) || 0, rto: Number(history?.rto) || 0, priorOrders: Number(history?.priorOrders) || 0, pin: { orders: Number(history?.pinOrders) || 0, bad: Number(history?.pinBad) || 0 } }) };
}
