"use client";
import { useState, useTransition } from "react";
import { saveSettings } from "@/lib/actions/admin";
import { Field } from "./Fields";

const G = [
  ["Announcement ticker", [{ name: "ticker", label: "Ticker lines (one per line)", type: "textarea", full: true, help: "Scrolls across the top of every page." }]],
  ["Business & legal (used in policy pages)", [
    { name: "business_name", label: "Brand name", type: "text" }, { name: "legal_name", label: "Registered business name", type: "text" },
    { name: "address", label: "Registered address", type: "text", full: true }, { name: "gst_number", label: "GSTIN", type: "text" },
    { name: "jurisdiction", label: "Jurisdiction (city, India)", type: "text" }, { name: "grievance_name", label: "Grievance Officer name", type: "text" }]],
  ["Contact & social", [
    { name: "contact_email", label: "Support email", type: "text" }, { name: "contact_phone", label: "Support phone", type: "text" },
    { name: "instagram", label: "Instagram handle", type: "text", help: "e.g. myoomph (without @). Shows the Instagram link in the footer." }]],
  ["Shipping & policies", [
    { name: "free_shipping_min", label: "Free shipping above (₹)", type: "number" }, { name: "shipping_fee", label: "Flat shipping fee (₹)", type: "number" },
    { name: "dispatch_days", label: "Dispatch time (text)", type: "text" }, { name: "delivery_days", label: "Delivery time (text)", type: "text" },
    { name: "refund_days", label: "Refund processing (business days)", type: "number" }]],
  ["Payment options (checkout)", [
    { name: "online_disc_type", label: "Online payment discount", type: "select", options: [["none", "None"], ["percent", "Percentage"], ["flat", "Flat rupees"]] },
    { name: "online_disc_value", label: "Online discount value (% or ₹)", type: "number" },
    { name: "online_disc_cap", label: "Online discount: maximum in ₹ (for percentage)", type: "number", help: "0 = no cap." },
    { name: "online_ship_mode", label: "Delivery for online orders", type: "select", options: [["min", "Free above the free-shipping minimum"], ["free", "Always free"], ["paid", "Always paid"]] },
    { name: "p1_pct", label: "COD part payment 1: % paid now", type: "number", help: "0 hides this option." }, { name: "p1_save", label: "Part payment 1: saving (₹)", type: "number" },
    { name: "p1_free_ship", label: "Part payment 1: free delivery", type: "checkbox" }, { name: "p1_waive_cod", label: "Part payment 1: waive the COD charge", type: "checkbox" },
    { name: "p2_pct", label: "COD part payment 2: % paid now", type: "number", help: "0 hides this option." }, { name: "p2_save", label: "Part payment 2: saving (₹)", type: "number" },
    { name: "p2_free_ship", label: "Part payment 2: free delivery", type: "checkbox" }, { name: "p2_waive_cod", label: "Part payment 2: waive the COD charge", type: "checkbox" },
    { name: "cod_full_enabled", label: "Allow \"pay everything on delivery\"", type: "checkbox", help: "Uses the COD delivery fee below and a WhatsApp confirmation before dispatch." }]],
  ["Cash on delivery & contact", [
    { name: "cod_enabled", label: "Offer cash on delivery (COD)", type: "checkbox" },
    { name: "cod_fee", label: "COD delivery fee (₹)", type: "number", help: "Added to every COD order and shown at checkout." },
    { name: "manufacturer", label: "Manufacturer / packer details", type: "textarea", full: true, help: "Name, address and licence numbers as printed on your packs. Shown on the How we make it page. Blank = that section is hidden." },
    { name: "whatsapp", label: "WhatsApp number (with country code)", type: "text", help: "e.g. 919876543210. Shows a chat button on the site. Blank = hidden." },
    { name: "chat_enabled", label: "Show the Oomph helper chat on the site", type: "checkbox", help: "Off by default. Tick to show the chat button." },
    { name: "sales_mode", label: "Sales counter on product pages", type: "select", options: [["off", "Off"], ["manual", "Manual number (for testing)"], ["auto", "Real orders from the last 7 days"]], help: "Shows a small 'bought this week' pill. Manual shows the number below (a little different on each product). Auto counts real paid orders." },
    { name: "sales_number", label: "Manual counter number", type: "number", help: "Used when the mode is Manual." },
    { name: "sales_min", label: "Auto mode: only show above", type: "number", help: "Hides the pill until a product has at least this many sales in 7 days." },
    { name: "demo_reviews", label: "Testing: show sample reviews on products that have none", type: "checkbox", help: "Untick before launch. The delete buttons in Admin > Reviews also switch this off." },
    { name: "stats_on", label: "Show the numbers block on product pages", type: "checkbox" },
    { name: "stats_vary", label: "Test mode: vary the numbers a little on each product", type: "checkbox", help: "For testing only, so every product does not show identical figures. Untick once you enter real figures." },
    { name: "stats_title", label: "Numbers block heading", type: "text" },
    { name: "stats_rows", label: "Numbers (one per line: figure|what it means)", type: "textarea", full: true, help: "e.g. 41%|less frizz after 6 washes*. Up to 4 lines. Use only figures from your own tests." },
    { name: "stats_note", label: "Numbers footnote", type: "textarea", full: true, help: "Say how the numbers were measured. Edit this before launch." },
    { name: "ga4_id", label: "Google Analytics 4 Measurement ID", type: "text", help: "Looks like G-XXXXXXXXXX. Blank = off." },
    { name: "gads_id", label: "Google Ads ID", type: "text", help: "Looks like AW-1234567890. Used for remarketing and purchase conversions." },
    { name: "gads_label", label: "Google Ads purchase conversion label", type: "text", help: "The part after the slash in the conversion tag, e.g. AbC-D_efG123." },
    { name: "meta_pixel_id", label: "Meta (Facebook) Pixel ID", type: "text", help: "Digits only, from Meta Events Manager. Tracks PageView, ViewContent, AddToCart, InitiateCheckout and Purchase for your ads. Blank = off." }]],
];

export default function SettingsForm({ settings }) {
  const [v, setV] = useState({ ...settings, ticker: (settings.ticker || []).join("\n") });
  const [msg, setMsg] = useState(null), [pending, start] = useTransition();
  return (
    <div>
      {G.map(([title, fields]) => <div className="panel" key={title}><h2 style={{ marginTop: 0 }}>{title}</h2><div className="af">{fields.map((f) => <Field key={f.name} f={f} value={v[f.name]} onChange={(x) => setV((s) => ({ ...s, [f.name]: x }))} />)}</div></div>)}
      <div className="bar-actions"><button className="abtn" disabled={pending} onClick={() => start(async () => { const r = await saveSettings(v); setMsg(r.error ? { err: r.error } : { ok: "Settings saved" }); })}>{pending ? "Saving…" : "Save settings"}</button>{msg && <span className={"flash" + (msg.err ? " err" : "")} style={{ margin: 0 }}>{msg.err || msg.ok}</span>}</div>
    </div>
  );
}
