import { inr } from "@/lib/format";
// Top bar: one line on ink. Edit the line in Admin > Settings (first line of the announcements list).
export default function Ticker({ items, freeMin }) {
  let line = (items && items[0]) || "Pick a pack of 3 and save 15%";
  if (Number(freeMin) > 0 && /free shipping/i.test(line)) line = line.replace(/₹\s?[\d,]+/, inr(freeMin));
  return <div className="om-tick" role="region" aria-label="Announcement"><p>{line}</p></div>;
}
