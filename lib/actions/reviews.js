"use server";
import { revalidatePath } from "next/cache";
import { guard } from "../admin";
import { serviceClient } from "../supabase/server";
import { demoFor } from "../demoReviews";

async function sampleOff(on) {
  const db = serviceClient(); const { data } = await db.from("site_settings").select("value").eq("key", "site").maybeSingle();
  await db.from("site_settings").upsert({ key: "site", value: { ...(data?.value || {}), demo_reviews: on }, updated_at: new Date().toISOString() });
}
const refresh = () => { revalidatePath("/", "layout"); revalidatePath("/admin/reviews"); };

/** Test data: adds sample reviews (flagged demo) to every product. */
export async function addDemoReviews() {
  { const g = await guard("reviews"); if (g) return g; }
  const db = serviceClient();
  const { data: prods, error: e0 } = await db.from("products").select("slug,category");
  if (e0) return { error: e0.message };
  await db.from("reviews").delete().eq("demo", true);
  const rows = (prods || []).flatMap((p) => demoFor(p.slug, p.category));
  if (!rows.length) return { error: "No products found." };
  const { error } = await db.from("reviews").insert(rows);
  if (error) return { error: error.message };
  await sampleOff(true); refresh(); return { ok: true, count: rows.length };
}
/** Removes only the sample reviews added above. */
export async function deleteDemoReviews() {
  { const g = await guard("reviews"); if (g) return g; }
  const { error } = await serviceClient().from("reviews").delete().eq("demo", true);
  if (error) return { error: error.message }; await sampleOff(false); refresh(); return { ok: true };
}
/** Removes EVERY review, demo or real. The caller must pass confirm "DELETE". */
export async function deleteAllReviews(confirm) {
  { const g = await guard("reviews"); if (g) return g; }
  if (confirm !== "DELETE") return { error: "Type DELETE to confirm." };
  const { error } = await serviceClient().from("reviews").delete().not("id", "is", null);
  if (error) return { error: error.message }; await sampleOff(false); refresh(); return { ok: true };
}
