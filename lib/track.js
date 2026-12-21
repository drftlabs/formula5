// ONE place every storefront event goes through. It feeds the Meta Pixel and Google (GA4 + Google Ads), and does nothing
// if a tool is not loaded or the visitor blocks it. Safe to call anywhere.
const GA = { ViewContent: "view_item", AddToCart: "add_to_cart", InitiateCheckout: "begin_checkout", AddPaymentInfo: "add_payment_info", Purchase: "purchase" };

export const pixelItem = (p, qty = 1) => ({ id: p.id, quantity: qty, item_price: p.price });
// GA4 item shape: id, name, price, quantity, INR
export const gaItem = (p, qty = 1) => ({ item_id: String(p.id || p.item_id), item_name: p.name || p.item_name || "", price: Number(p.price) || 0, quantity: qty });

export function track(event, data = {}, eventId) {
  try {
    if (typeof window === "undefined") return;
    const { items, ...meta } = data;
    if (typeof window.fbq === "function") window.fbq("track", event, meta, eventId ? { eventID: eventId } : undefined);
    if (typeof window.gtag === "function" && GA[event]) {
      let list = items;
      if (!list && event === "Purchase") { try { list = (JSON.parse(sessionStorage.getItem("tk_last") || "null")?.items || []).map((i) => ({ item_id: String(i.id || i.n), item_name: i.n, price: i.p, quantity: i.q })); } catch {} }
      const body = { currency: "INR", value: Number(meta.value) || 0, items: list || [] };
      if (event === "Purchase") {
        body.transaction_id = String(meta.order_id || eventId || "");
        window.gtag("event", "purchase", body);
        const to = window.__omGadsTo; // "AW-123/label", set by GoogleTag when a conversion label exists
        if (to) window.gtag("event", "conversion", { send_to: to, value: body.value, currency: "INR", transaction_id: body.transaction_id });
      } else window.gtag("event", GA[event], body);
    }
  } catch {}
}
