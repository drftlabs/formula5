"use client";
import { useEffect, useRef, useState } from "react";
// Offers: swipe sideways, small squares show where you are.
export default function OfferStrip({ items }) {
  const ref = useRef(), [on, setOn] = useState(0);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const f = () => { const w = el.firstElementChild?.getBoundingClientRect().width || 1; setOn(Math.round(el.scrollLeft / (w + 10))); };
    el.addEventListener("scroll", f, { passive: true }); return () => el.removeEventListener("scroll", f);
  }, []);
  if (!items?.length) return null;
  return (
    <div className="om-off">
      <h3 className="om-sech">Offers</h3>
      <ul ref={ref} className="om-off-row">{items.map((o) => <li key={o.t}><i aria-hidden="true">{o.i}</i><span><b>{o.t}</b><em>{o.d}</em></span></li>)}</ul>
      {items.length > 1 && <div className="om-off-dots" aria-hidden="true">{items.map((o, n) => <i key={o.t} className={n === on ? "on" : ""} />)}</div>}
    </div>
  );
}
