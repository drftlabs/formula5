// Client-side helpers for first-party traffic stats (page views, add to bag, checkout). Never throws.
const rnd = () => (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : "x" + Math.random().toString(36).slice(2) + Date.now().toString(36));
export function ids() {
  let vid = "", sid = "";
  try { vid = localStorage.getItem("tk_vid") || ""; if (!vid) { vid = rnd(); localStorage.setItem("tk_vid", vid); } } catch {}
  try { sid = sessionStorage.getItem("tk_sid") || ""; if (!sid) { sid = rnd(); sessionStorage.setItem("tk_sid", sid); } } catch { sid = vid; }
  return { vid, sid };
}
// The ad a visitor came from. Read once from the landing URL and kept for the visit (sessionStorage).
// Meta macros that fill these in: utm_source={{site_source_name}} utm_campaign={{campaign.name}} utm_content={{ad.name}} utm_term={{placement}}
export function attribution() {
  try {
    const KEY = "tk_att"; const stored = JSON.parse(sessionStorage.getItem(KEY) || "null");
    const q = new URLSearchParams(location.search);
    const placement = q.get("placement") || q.get("utm_term") || "", campaign = q.get("utm_campaign") || "", ad = q.get("utm_content") || q.get("ad") || "";
    if (placement || campaign || ad) { const a = { placement, campaign, ad }; sessionStorage.setItem(KEY, JSON.stringify(a)); return a; }
    return stored || {};
  } catch { return {}; }
}
export function ping(body) {
  try {
    if (typeof window === "undefined") return;
    const data = JSON.stringify({ ...ids(), att: attribution(), ...body });
    if (navigator.sendBeacon) { if (navigator.sendBeacon("/api/e", new Blob([data], { type: "text/plain" }))) return; }
    fetch("/api/e", { method: "POST", body: data, keepalive: true, headers: { "Content-Type": "text/plain" } }).catch(() => {});
  } catch {}
}
