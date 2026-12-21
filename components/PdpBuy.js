"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useShop } from "./ShopProvider";
import { inr, pctOff } from "@/lib/format";
import { Stars } from "./Star";

// Pack picker (Pack of 3 first, Pack of 1 selected unless the link says ?pack=2 or ?pack=3), Add to cart, Buy now,
// and a sticky bar on phones that appears once the Add to cart button has scrolled away.
export default function PdpBuy({ p, packs, sold, rating, chips = [], initialPack = 1 }) {
  const { add, setQc } = useShop();
  const first = Math.max(0, packs.findIndex((x) => x.n === Number(initialPack)));
  const [i, setI] = useState(first), [just, setJust] = useState(false), [away, setAway] = useState(false);
  const btn = useRef();
  useEffect(() => {
    const el = btn.current; if (!el || !("IntersectionObserver" in window)) return;
    const o = new IntersectionObserver(([e]) => setAway(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
    o.observe(el); return () => o.disconnect();
  }, []);
  const k = packs[i], off = pctOff(k.price, k.mrp), one = packs.find((x) => x.n === 1) || packs[0];
  const order = [...packs].sort((a, b) => b.n - a.n);
  const line = () => ({ ...p, price: k.price });
  const addBag = () => { add(line(), String(k.n), 1, false); setJust(true); setTimeout(() => setJust(false), 1600); };
  const buyNow = () => { add(line(), String(k.n), 1, true); setQc(true); };
  const save = (x) => Math.max(0, one.price * x.n - x.price);
  return (
    <div className="om-buy">
      {rating?.count > 0 && <a className="om-rate" href="#reviews" aria-label={`Rated ${rating.avg} out of 5 from ${rating.count} reviews`}><Stars value={rating.avg} /><b>{rating.avg.toFixed(1)}</b><small>({rating.count} {rating.count === 1 ? "review" : "reviews"})</small></a>}
      <div className="om-pdprice"><b>{inr(k.price)}</b>{k.mrp > k.price && <s>{inr(k.mrp)}</s>}{off > 0 && <em>{off}% off</em>}<small>Inclusive of all taxes</small></div>
      <div className="om-packs" role="radiogroup" aria-label="Choose a pack">
        {order.map((x) => {
          const n = packs.indexOf(x), on = n === i;
          return (
            <button key={x.n} role="radio" aria-checked={on} className={"om-pack" + (on ? " on" : "")} onClick={() => setI(n)}>
              <span className="om-pack-t">Pack of {x.n}{x.n === 3 && <i>Best value</i>}</span>
              <span className="om-pack-p"><b>{inr(x.price)}</b>{x.mrp > x.price && <s>{inr(x.mrp)}</s>}</span>
              <small>{inr(Math.round(x.price / x.n))} per piece{x.n > 1 && save(x) > 0 ? `, save ${inr(save(x))}` : ""}</small>
            </button>
          );
        })}
      </div>
      {chips.length > 0 && <div className="om-good"><span>Good for:</span>{chips.map((c) => <em key={c}>{c}</em>)}</div>}
      <div className="om-act" ref={btn}>
        <button className="btn om-add" disabled={sold} onClick={addBag}>{sold ? "Sold out" : just ? "Added" : `Add to cart, ${inr(k.price)}`}</button>
        {!sold && <button className="btn alt om-now" onClick={buyNow}>Buy now</button>}
      </div>
      {!sold && <div className={"om-sticky" + (away ? " show" : "")} role="region" aria-label="Buy" inert={away ? undefined : ""}>
        <div><b>{p.name}</b><span>Pack of {k.n}, {inr(k.price)}</span></div>
        <button className="btn" onClick={addBag}>{just ? "Added" : "Add to cart"}</button>
      </div>}
    </div>
  );
}
