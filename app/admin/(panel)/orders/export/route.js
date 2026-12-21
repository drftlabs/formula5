import { getAdmin } from "@/lib/admin";
import { serviceClient } from "@/lib/supabase/server";
import { toCSV } from "@/lib/csv";

export const dynamic = "force-dynamic";

// Download orders as CSV. Optional ?status=paid  (the same file layout works for the courier / shipping partner).
// cod_to_collect = cash the courier must collect on delivery (0 for prepaid orders).
export async function GET(req) {
  if (!(await getAdmin())) return new Response("Unauthorized", { status: 401 });
  const sp = new URL(req.url).searchParams, status = sp.get("status"), risky = sp.get("risk") === "1";
  let q = serviceClient().from("orders").select("*").neq("status", "pending_payment").order("created_at", { ascending: false }).limit(5000);
  if (status && status !== "all") q = q.eq("status", status);
  if (risky) { const { data: rr } = await serviceClient().from("order_risk").select("order_id").eq("marked", true).limit(5000); q = q.in("id", (rr || []).map((x) => x.order_id).concat(["00000000-0000-0000-0000-000000000000"])); }
  const { data } = await q;
  const riskBy = {}; { const ids = (data || []).map((o) => o.id); for (let i = 0; i < ids.length; i += 200) { const { data: rr } = await serviceClient().from("order_risk").select("*").in("order_id", ids.slice(i, i + 200)); (rr || []).forEach((x) => (riskBy[x.order_id] = x)); } }
  const rows = (data || []).map((o) => ({
    order_number: o.order_number, date: o.created_at, status: o.status, name: o.name, email: o.email, phone: o.phone,
    address: [o.shipping_address?.line1, o.shipping_address?.line2, o.shipping_address?.area].filter(Boolean).join(", "), city: o.shipping_address?.city, state: o.shipping_address?.state, pin: o.shipping_address?.pin,
    items: (o.items || []).map((i) => `${i.name}${i.color ? " (" + i.color + ")" : ""} Pack ${i.size} x${i.qty}`).join(" | "), quantity: (o.items || []).reduce((t, i) => t + i.qty, 0),
    subtotal: o.subtotal, discount: o.discount || 0, discount_code: o.discount_code || "", shipping: o.shipping, total: o.total,
    payment_method: (o.payment_method || "online").toUpperCase(), paid_online: o.amount_paid || 0, cod_to_collect: o.amount_due || 0, payment_id: o.razorpay_payment_id,
    call_to_check: riskBy[o.id]?.marked ? "YES" : "", token_paid: riskBy[o.id]?.token || 0, token_refund_due: riskBy[o.id]?.refund_due ? "YES" : "",
    courier: o.courier || "", tracking_number: o.tracking_number || "", tracking_url: o.tracking_url || "",
  }));
  const cols = ["call_to_check", "token_paid", "token_refund_due", "order_number", "date", "status", "name", "email", "phone", "address", "city", "state", "pin", "items", "quantity", "subtotal", "discount", "discount_code", "shipping", "total", "payment_method", "paid_online", "cod_to_collect", "payment_id", "courier", "tracking_number", "tracking_url"];
  return new Response(toCSV(rows, cols), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="oomph-orders-${new Date().toISOString().slice(0, 10)}.csv"` } });
}
