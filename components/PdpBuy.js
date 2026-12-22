"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useShop } from "./ShopProvider";
import { inr, pctOff } from "@/lib/format";
import { Stars } from "./Star";

// Pack picker (Pack of 3 first, Pack of 1 selected unless the link says ?pack=2 or ?pack=3), Add to cart, Buy now,
// and a sticky bar on phones that appears once the Add to cart button has scrolled away.
export default function PdpBuy({ p, packs, sold, rating, chips = [], keyIng = "", top = [], net = "", short = "", initialPack = 1 }) {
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
  const order = [...packs].sort((a, b) => a.n - b.n);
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
              {x.n === 3 && <i className="om-pack-badge">Best value</i>}
              <span className="om-pack-t">Pack of {x.n}</span>
              <span className="om-pack-p"><b>{inr(x.price)}</b>{x.mrp > x.price && <s>{inr(x.mrp)}</s>}</span>
              <small>{x.n === 1 ? "Start here" : save(x) > 0 ? `Save ${inr(save(x))}` : `${inr(Math.round(x.price / x.n))} each`}</small>
            </button>
          );
        })}
      </div>
      <p className="om-pack-note" aria-live="polite">
        {k.n === 1 && <>You get 1 x {short}{net ? `, ${net}` : ""}. The easy way to try it. {inr(k.price)} for the one.</>}
        {k.n === 2 && <>You get 2 x {short}{net ? `, ${net} each` : ""}. One to use, one spare{save(k) > 0 ? `, and you save ${inr(save(k))}` : ""}. {inr(Math.round(k.price / 2))} each.</>}
        {k.n === 3 && <>You get 3 x {short}{net ? `, ${net} each` : ""}. Stock up or share{save(k) > 0 ? `, and you save ${inr(save(k))}` : ""}. {inr(Math.round(k.price / 3))} each. Our best value.</>}
      </p>
      {chips.length > 0 && <div className="om-good"><span>Good for:</span>{chips.map((c) => <em key={c}>{c}</em>)}</div>}
      {(keyIng || top.length > 0) && (
        <div className="om-ing">
          <span className="om-ing-h">Main ingredients</span>
          {keyIng && <p className="om-ing-k">{keyIng}</p>}
          {top.length > 0 && <ul>{top.slice(0, 5).map((t) => <li key={t}>{t}</li>)}</ul>}
          <a href="#ingredients-full" onClick={(e) => { const d = document.querySelector(".om-acc details:nth-of-type(4)"); if (d) { d.open = true; } }}>See the full list</a>
        </div>
      )}
      <div className="om-act" ref={btn}>
        <button className="btn om-add" disabled={sold} onClick={addBag}>{sold ? "Sold out" : just ? "Added" : `Add to cart, ${inr(k.price)}`}</button>
        {!sold && <button className="btn alt om-now" onClick={buyNow}>Buy now</button>}
      </div>
      {!sold && <div className={"om-sticky" + (away ? " show" : "")} role="region" aria-label="Buy" inert={away ? undefined : ""}>
        <div><b>{p.name}</b><span>Pack of {k.n}, {inr(k.price)}</span></div>
        <button className="btn om-buy" onClick={buyNow}>Buy now</button>
      </div>}
    </div>
  );
}
