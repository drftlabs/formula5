"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useShop } from "./ShopProvider";
import { Stars } from "./Star";
import KitGallery from "./KitGallery";
import KitRitual from "./KitRitual";
import { inr } from "@/lib/format";
import { ping } from "@/lib/analytics";
import { track } from "@/lib/track";
import { KITS, KIT_ORDER, ITEMS, ITEM_ORDER, COMPARE, UPSELL, EXTRA_SHOTS, imgStyle } from "@/lib/kits/shaveKit";

// Everything on /shave-kit that depends on which kit is selected. Prices, MRP, stock and photos arrive from the server (database).
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const Tick = () => <svg className="sk-tick" viewBox="0 0 24 24" aria-label="Included"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;

export default function ShaveKitClient({ kits, initial, trust, links, refill, showPlaceholders }) {
  const { add, setDrawer, setQc } = useShop();
  const keys = KIT_ORDER.filter((k) => kits[k]);
  const [kit, setKit] = useState(keys.includes(initial) ? initial : keys[0]);
  const [ritual, setRitual] = useState(keys.includes(initial) ? initial : keys[0]);
  const [qty, setQty] = useState(1), [drawer, setDrawerOpen] = useState(false), [just, setJust] = useState(false);
  const selRef = useRef();
  const [pop, setPop] = useState(null);
  useEffect(() => { if (!pop) return; const f = (e) => e.key === "Escape" && setPop(null); document.addEventListener("keydown", f); const o = document.body.style.overflow; document.body.style.overflow = "hidden"; return () => { document.removeEventListener("keydown", f); document.body.style.overflow = o; }; }, [pop]);
  const k = kits[kit], meta = KITS[kit];
  const save = k.mrp - k.price, savePct = k.mrp > k.price ? Math.round((save / k.mrp) * 100) : 0;

  // worth if bought separately: only when every product has an MRP in the data file
  const parts = ITEM_ORDER.filter((id) => ITEMS[id].qty[kit] > 0 && !ITEMS[id].noDescription);
  const worth = parts.every((id) => ITEMS[id].mrp > 0) ? parts.reduce((t, id) => t + ITEMS[id].mrp * ITEMS[id].qty[kit], 0) : 0;

  // ---- kit switch (no reload, URL kept in sync, back button works)
  const switchKit = useCallback((to, push = true, scroll = false) => {
    if (!kits[to]) return;
    setKit(to); setRitual(to); setQty(1);
    if (push) { try { history.pushState({ kit: to }, "", `?kit=${to}`); } catch {} ping({ t: "kit_switch", path: location.pathname, d: to }); }
    if (scroll) selRef.current?.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" });
  }, [kits]);
  useEffect(() => {
    const pop = () => { const q = new URLSearchParams(location.search).get("kit"); const to = kits[q] ? q : keys[0]; setKit(to); setRitual(to); };
    addEventListener("popstate", pop); return () => removeEventListener("popstate", pop);
  }, []); // eslint-disable-line
  useEffect(() => { track("ViewContent", { content_ids: [k.id], content_name: k.name, content_type: "product", value: k.price, currency: "INR" }); }, [kit]); // eslint-disable-line

  const line = (key) => { const x = kits[key]; return { id: x.id, slug: x.slug, name: x.name, price: x.price, images: x.images }; };
  const addKit = (key = kit, n = 1, open = true) => { add(line(key), "1", n, true); if (open) setDrawer(true); };
  const addBtn = () => { addKit(kit, qty); setJust(true); setTimeout(() => setJust(false), 1800); };
  const buyNow = () => { add(line(kit), "1", qty, true); setQc(true); };
  const toggleDrawer = () => { const v = !drawer; setDrawerOpen(v); if (v) ping({ t: "ritual_open", path: location.pathname, d: ritual }); };

  // kit photos (database) -> each product shot -> extra angles / styling shots
  const images = [...k.images, ...parts.filter((id) => ITEMS[id].gallery !== false).map((id) => ITEMS[id].image), ...(EXTRA_SHOTS[kit] || [])].filter((v, i, a) => v && a.indexOf(v) === i);

  return (
    <>
      {/* 3.2 kit selector */}
      <section className="sk-sec" id="kits" ref={selRef} aria-label="Choose your kit">
        <div className="sk-wrap">
          <div className="sk-cards" role="radiogroup" aria-label="Shave kit">
            {keys.map((key) => {
              const m = KITS[key], x = kits[key], on = key === kit;
              return (
                <button key={key} type="button" role="radio" aria-checked={on} className={"sk-card" + (on ? " on" : "")} onClick={() => switchKit(key)}>
                  <span className="th"><img src={x.images[0]} alt="" width="200" height="200" style={imgStyle(x.images[0])} loading="lazy" /></span>
                  <span className="tx">
                    <span className={"sk-badge" + (key === "premium" ? " hot" : "")}>{m.badge}</span>
                    <b className="nm">{x.name.replace("Formula5 ", "")}</b>
                    <span className="ln">{m.line}</span>
                    <span className="it">{m.itemCount} items</span>
                    <span className="sk-pr"><b>{inr(x.price)}</b>{x.mrp > x.price && <s>{inr(x.mrp)}</s>}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div key={kit} className="sk-fade">
        {/* 3.3 gallery + buy box */}
        <section className="sk-sec" aria-label={k.name}>
          <div className="sk-wrap sk-pdp">
            <KitGallery images={images} alt={k.name} />
            <div className="sk-buy">
              <h2 className="sk-name"><i aria-hidden="true" />{k.name}</h2>
              {k.rating.count > 0 && <a className="sk-rate" href="#reviews" aria-label={`Rated ${k.rating.avg} out of 5 from ${k.rating.count} reviews`}><Stars value={k.rating.avg} /><b>{k.rating.avg.toFixed(1)}</b><small>({k.rating.count})</small></a>}
              <div className="sk-price"><b>{inr(k.price)}</b>{k.mrp > k.price && <s>{inr(k.mrp)}</s>}</div>
              {savePct > 0 && <p className="sk-save">You save {inr(save)} ({savePct}%)</p>}
              {worth > 0 && <p className="sk-worth">Worth {inr(worth)} if bought separately</p>}
              <p className="sk-line">{meta.line} · {meta.itemCount} items</p>
              <div className="sk-act">
                <div className="sk-qty" role="group" aria-label="Quantity">
                  <button type="button" aria-label="Fewer" onClick={() => setQty(Math.max(1, qty - 1))}>−</button><span aria-live="polite">{qty}</span><button type="button" aria-label="More" onClick={() => setQty(Math.min(10, qty + 1))}>+</button>
                </div>
                <button type="button" className="sk-btn" disabled={k.sold} onClick={addBtn}>{k.sold ? "Sold out" : just ? "Added ✓" : "Add to cart"}</button>
              </div>
              {!k.sold && <button type="button" className="sk-btn sk-alt" onClick={buyNow}>Buy now</button>}
              <ul className="sk-trust">
                {trust.min > 0 && <li>Free shipping above {inr(trust.min)}</li>}
                {trust.cod && <li>Cash on delivery available</li>}
                {trust.days && <li>Delivery in {trust.days}</li>}
                <li><Link href="/policies/refund">Refund &amp; cancellation policy</Link></li>
              </ul>
              {refill && <p className="sk-upsell">{UPSELL} <Link href={`/products/${refill.slug}`}>{inr(refill.price)} · View refill pack</Link></p>}
            </div>
          </div>
        </section>

        {/* 3.4 products inside + ritual drawer */}
        <section className="sk-sec" aria-label="What's inside">
          <div className="sk-wrap">
            <button type="button" className={"sk-inside" + (drawer ? " open" : "")} aria-expanded={drawer} aria-controls="sk-drawer" onClick={toggleDrawer}>
              <span><b>See what&apos;s inside</b><small>{meta.itemCount} items · {meta.stepCount} steps</small></span>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
            </button>
            <div id="sk-drawer" className={"sk-collapse" + (drawer ? " open" : "")}>
              <div className="in" inert={drawer ? undefined : ""}>
                <KitRitual kit={kit} ritual={ritual} setRitual={setRitual} switchKit={(to) => switchKit(to, true, false)} onAddKit={() => addKit(ritual, 1)} sold={kits[ritual].sold} />
              </div>
            </div>
          </div>
        </section>

        {/* 3.5 what's in the box */}
        <section className="sk-sec" aria-label="What's in the box">
          <div className="sk-wrap">
            <p className="sk-eyebrow">The box</p><h2 className="sk-h2">What&apos;s in the box</h2><span className="sk-swoosh" aria-hidden="true" />
            <ul className="sk-box">
              {ITEM_ORDER.map((id) => {
                const it = ITEMS[id], q = it.qty[kit];
                if (q > 0) return <li key={id}><button type="button" className="sk-tilebtn" onClick={() => setPop(id)} aria-haspopup="dialog" aria-label={`${it.name}: view details`}><span className="im"><img src={it.image} alt="" width="240" height="240" style={imgStyle(it.image)} loading="lazy" /></span><b>{it.name}</b><small>{[it.size, q > 1 ? `×${q}` : ""].filter(Boolean).join(" · ") || "×1"}</small></button></li>;
                const prem = it.qty.premium > 0 && kits.premium;
                return prem ? (
                  <li key={id} className="lock"><button type="button" className="sk-tilebtn" onClick={() => setPop(id)} aria-haspopup="dialog" aria-label={`${it.name}: view details`}><span className="im"><img src={it.image} alt="" width="240" height="240" style={imgStyle(it.image)} loading="lazy" /></span><b>{it.name}</b><small>{it.size}</small><em>Premium only</em></button>
                    <button type="button" onClick={() => switchKit("premium", true, true)}>Get them in Premium</button></li>
                ) : null;
              })}
            </ul>
          </div>
        </section>

        {pop && ITEMS[pop] && (
          <div className="sk-pop" role="dialog" aria-modal="true" aria-label={ITEMS[pop].name} onClick={() => setPop(null)}>
            <div className="sk-pop-card" onClick={(e) => e.stopPropagation()}>
              <button type="button" className="sk-pop-x" aria-label="Close" autoFocus onClick={() => setPop(null)}>×</button>
              <span className="im"><img src={ITEMS[pop].image} alt={ITEMS[pop].name} style={imgStyle(ITEMS[pop].image)} /></span>
              <h3>{ITEMS[pop].name}</h3>
              <p className="sz">{[ITEMS[pop].size, ITEMS[pop].qty[kit] > 1 ? `×${ITEMS[pop].qty[kit]} in this kit` : ""].filter(Boolean).join(" · ")}</p>
              <p>{ITEMS[pop].lines.slice(0, 2).join(" ")}</p>
            </div>
          </div>
        )}

        {/* 3.6 product descriptions */}
        <section className="sk-sec" aria-label="Product descriptions">
          <div className="sk-wrap">
            <p className="sk-eyebrow">Every product</p><h2 className="sk-h2">Made for the ritual</h2><span className="sk-swoosh" aria-hidden="true" />
            <div className="sk-desc">
              {parts.map((id) => {
                const it = ITEMS[id], hero = it.hero || (showPlaceholders || !/\[HERO/.test(it.heroLabel) ? it.heroLabel : "");
                return (
                  <article key={id} className="sk-d">
                    <h3><i aria-hidden="true" />{it.name}{it.size ? <small> · {it.size}</small> : null}</h3>
                    {it.benefit && <p className="bn">{it.benefit}</p>}
                    {hero && <p className="sk-herol"><span>Hero:</span> {hero}</p>}
                    <ul>{it.lines.map((l) => <li key={l}>{l}</li>)}</ul>
                    {links[id] && <Link href={`/products/${links[id]}`}>Full details</Link>}
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* 3.7 compare */}
      {keys.length === 2 && (
        <section className="sk-sec" aria-label="Compare kits">
          <div className="sk-wrap">
            <p className="sk-eyebrow">Compare</p><h2 className="sk-h2">Premium vs Starter</h2><span className="sk-swoosh" aria-hidden="true" />
            <div className="sk-cmp-w">
              <table className="sk-cmp">
                <thead><tr><th scope="col"><span className="sk-sr">Feature</span></th><th scope="col">Premium</th><th scope="col">Starter</th></tr></thead>
                <tbody>
                  <tr><th scope="row">Price</th><td><b>{inr(kits.premium.price)}</b></td><td><b>{inr(kits.starter.price)}</b></td></tr>
                  {COMPARE.map((r) => (
                    <tr key={r.label}><th scope="row">{r.label}</th>{["premium", "starter"].map((c) => <td key={c}>{r[c] === true ? <Tick /> : r[c] === false ? <span className="sk-dash" aria-label="Not included">—</span> : r[c]}</td>)}</tr>
                  ))}
                </tbody>
                <tfoot><tr><td />{["premium", "starter"].map((c) => <td key={c}><button type="button" className="sk-btn sm" disabled={kits[c].sold} onClick={() => addKit(c, 1)}>{kits[c].sold ? "Sold out" : "Add to cart"}</button></td>)}</tr></tfoot>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* 3.11 floating buy bar: always on screen, like the product pages. Hidden if the kit is sold out. */}
      {!k.sold && (
        <div className="sk-float" role="region" aria-label="Buy">
          <img src={k.images[0]} alt="" width="44" height="44" style={imgStyle(k.images[0])} />
          <span className="sk-fnm"><b>{k.name.replace("Formula5 ", "")}</b><small>{inr(k.price)}{k.mrp > k.price && <s>{inr(k.mrp)}</s>}</small></span>
          <button type="button" className="sk-btn sk-alt sm sk-fadd" onClick={() => addKit(kit, 1)}>Add to cart</button>
          <button type="button" className="sk-btn sm sk-fnow" onClick={() => { add(line(kit), "1", 1, true); setQc(true); }}>Buy now</button>
        </div>
      )}
    </>
  );
}
