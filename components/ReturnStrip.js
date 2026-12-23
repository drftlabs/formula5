import { inr } from "@/lib/format";
// Three trust points above the footer. The free-shipping figure follows Admin > Settings.
export default function ReturnStrip({ freeMin }) {
  const items = [
    ["M3 12a9 9 0 1 0 3-6.7M3 4v5h5", "7-day returns", "Not right? Send it back within 7 days."],
    ["M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a1.7 1.7 0 1 0 0-.1M17 19a1.7 1.7 0 1 0 0-.1", Number(freeMin) > 0 ? `Free shipping above ${inr(freeMin)}` : "Free shipping on bigger orders", "Tracked, and on its way fast."],
    ["M3 7h18v10H3zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5", "Cash on delivery", "Pay when it arrives."],
  ];
  return (
    <section className="om-ret" aria-label="Returns and delivery">
      <ul className="om-wrap">{items.map(([d, t, s]) => <li key={t}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg><div><b>{t}</b><span>{s}</span></div></li>)}</ul>
    </section>
  );
}
