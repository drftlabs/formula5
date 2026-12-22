import { inr } from "@/lib/format";
// Top bar: a line that keeps moving. Lines come from Admin > Settings (announcements list); sensible defaults if empty.
const DEFAULT = ["Pick a pack of 3 and save 15%", "Cash on delivery available", "Free shipping on bigger orders", "Skin with a bit of oomph"];
export default function Ticker({ items, freeMin }) {
  let list = (items || []).filter(Boolean); if (!list.length || list.length === 1) list = [...list, ...DEFAULT.filter((d) => !list.includes(d))];
  list = list.map((l) => (Number(freeMin) > 0 && /free shipping/i.test(l) ? l.replace(/₹\s?[\d,]+/, inr(freeMin)) : l));
  const row = (k) => <ul className="om-mq-row" aria-hidden={k ? "true" : undefined}>{list.map((t, n) => <li key={n}>{t}<i aria-hidden="true" /></li>)}</ul>;
  return <div className="om-tick" role="region" aria-label="Announcement"><div className="om-mq">{row(0)}{row(1)}{row(2)}</div></div>;
}
