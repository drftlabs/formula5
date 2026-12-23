"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useShop } from "./ShopProvider";
import { inr, pctOff, packName } from "@/lib/format";
import { Stars } from "./Star";
import NotifyMe from "./NotifyMe";

// Flies a copy of the product picture into the bag icon.
function fly() {
  try {
    const bag = document.querySelector("[data-bag]"); if (!bag || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const imgs = [...document.querySelectorAll(".pg-track .pg-slide img")]; const src = imgs.find((i) => { const r = i.getBoundingClientRect(); return r.width > 0 && r.right > 0 && r.left < innerWidth; }) || imgs[0]; if (!src) return;
    const a = src.getBoundingClientRect(), b = bag.getBoundingClientRect(), s = 96;
    const c = document.createElement("img"); c.src = src.currentSrc || src.src; c.alt = ""; c.className = "om-fly";
    c.style.cssText = `position:fixed;z-index:9999;left:${a.left + a.width / 2 - s / 2}px;top:${Math.max(70, a.top + a.height / 2 - s / 2)}px;width:${s}px;height:${s}px;border-radius:18px;object-fit:cover;pointer-events:none;box-shadow:0 0 0 3px #FF6A2C`;
    document.body.appendChild(c);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - Math.max(70, a.top + a.height / 2 - s / 2) - s / 2;
    const an = c.animate([{ transform: "translate(0,0) scale(1)", opacity: 1 }, { transform: `translate(${dx * 0.55}px,${dy * 0.35 - 40}px) scale(.8)`, opacity: 1, offset: 0.5 }, { transform: `translate(${dx}px,${dy}px) scale(.12)`, opacity: .2 }], { duration: 760, easing: "cubic-bezier(.5,0,.3,1)" });
    an.onfinish = () => c.remove();
  } catch {}
}

// Pack picker (Pack of 3 first, Pack of 1 selected unless the link says ?pack=2 or ?pack=3), Add to cart, Buy now,
// and a sticky bar on phones that appears once the Add to cart button has scrolled away.
export default function PdpBuy({ p, packs, sold, rating, chips = [], keyIng = "", top = [], net = "", short = "", initialPack = 1, bundle = false }) {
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
  const addBag = () => { fly(); add(line(), String(k.n), 1, false); setJust(true); setTimeout(() => setJust(false), 1600); };
  const buyNow = () => { add(line(), String(k.n), 1, true); setQc(true); };
  const save = (x) => Math.max(0, one.price * x.n - x.price);
  return (
    <div className="om-buy">
      {rating?.count > 0 && <a className="om-rate" href="#reviews" aria-label={`Rated ${rating.avg} out of 5 from ${rating.count} reviews`}><Stars value={rating.avg} /><b>{rating.avg.toFixed(1)}</b><small>({rating.count} {rating.count === 1 ? "review" : "reviews"})</small></a>}
      <div className="om-pdprice"><b key={"p" + k.n} className="om-pop">{inr(k.price)}</b>{k.mrp > k.price && <s>{inr(k.mrp)}</s>}{bundle && k.mrp > k.price && <small className="om-sep">if bought separately</small>}{!bundle && off > 0 && <em>{off}% off</em>}<small>Inclusive of all taxes</small></div>
      {packs.length > 1 && <h3 className="om-sech">Select pack</h3>}
      {packs.length > 1 && <div className="om-packs" role="radiogroup" aria-label="Choose a pack">
        {order.map((x) => {
          const n = packs.indexOf(x), on = n === i;
          return (
            <button key={x.n} role="radio" aria-checked={on} className={"om-pack" + (on ? " on" : "")} onClick={() => setI(n)}>
              {x.n === 3 && <i className="om-pack-badge">Best value</i>}
              <span className="om-pack-t">{packName(x.n)}</span>
              <span className="om-pack-p"><b>{inr(x.price)}</b>{x.mrp > x.price && <s>{inr(x.mrp)}</s>}</span>
              <small>{x.n === 1 ? "Start here" : save(x) > 0 ? `Save ${inr(save(x))}` : `${inr(Math.round(x.price / x.n))} each`}</small>
            </button>
          );
        })}
      </div>}
      {packs.length > 1 && <p className="om-pack-note" aria-live="polite">
        {k.n === 1 && <>You get 1 x {short}{net ? `, ${net}` : ""}. The easy way to try it. {inr(k.price)} for the one.</>}
        {k.n === 2 && <>You get 2 x {short}{net ? `, ${net} each` : ""}. One to use, one spare{save(k) > 0 ? `, and you save ${inr(save(k))}` : ""}. {inr(Math.round(k.price / 2))} each.</>}
        {k.n === 3 && <>You get 3 x {short}{net ? `, ${net} each` : ""}. Stock up or share{save(k) > 0 ? `, and you save ${inr(save(k))}` : ""}. {inr(Math.round(k.price / 3))} each. Our best value.</>}
      </p>}
      {chips.length > 0 && <div className="om-good"><span>For:</span>{chips.map((c) => <em key={c}>{c}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></em>)}</div>}
      {top.length > 0 && <div className="om-main-ing"><span>Main ingredients</span><ul>{top.slice(0, 3).map((t) => <li key={t}>{String(t).replace(/^\s*[\d.]+%\s*/, (m) => m)}</li>)}</ul></div>}
      <div className="om-act" ref={btn}>
        <button className="btn om-add" disabled={sold} onClick={addBag}>{sold ? "Sold out" : just ? "Added" : `Add to cart, ${inr(k.price)}`}</button>
        {!sold && <button className="btn alt om-now" onClick={buyNow}>Buy now</button>}
      </div>
      {sold && <NotifyMe slug={p.slug} name={short} />}
      {!sold && <div className="om-sticky show" role="region" aria-label="Buy">
        <div className="om-st-info">
          <b className="om-st-name">{short}</b>
          {order.length > 1 ? (
            <select className="om-st-pack" aria-label="Choose pack" value={k.n} onChange={(e) => setI(packs.findIndex((x) => x.n === Number(e.target.value)))}>
              {order.map((x) => <option key={x.n} value={x.n}>{packName(x.n)} · {inr(x.price)}</option>)}
            </select>
          ) : <span className="om-st-one">{inr(k.price)}</span>}
        </div>
        <button className="btn om-buy" onClick={buyNow}>Buy now <i aria-hidden="true">·</i> <span key={"s" + k.n} className="om-flip">{inr(k.price)}</span></button>
      </div>}
    </div>
  );
}
