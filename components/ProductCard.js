"use client";
import Link from "next/link";
import { useState } from "react";
import { opt, srcSet, pics, imgFallback } from "@/lib/img";
import { useShop } from "./ShopProvider";
import { inr, splitName, pctOff } from "@/lib/format";
import { WishButton } from "./Wish";

export const totalStock = (p) => Object.values(p.sizes || {}).reduce((t, n) => t + (Number(n) || 0), 0);

// Photo 1 on cream, fades to photo 2 on hover (desktop). One chip in the range colour. A round + adds one and opens the bag.
export default function ProductCard({ p }) {
  const { add } = useShop();
  const [bad, setBad] = useState(false), [bad2, setBad2] = useState(false);
  const { short } = splitName(p.name);
  const pack = (Array.isArray(p.packs) && p.packs[0]) || { n: 1, price: p.price, mrp: p.compare_price };
  const off = pctOff(pack.price, pack.mrp);
  const sold = totalStock(p) === 0;
  const im = pics(p.images), alts = p.image_alt || [];
  const chip = (p.for_chips || [])[0];
  const quick = () => add({ ...p, price: pack.price }, String(pack.n), 1, false, null, null);
  return (
    <article className={"om-card" + (sold ? " is-sold" : "")} data-range={p.category}>
      <Link className="om-ph" href={`/products/${p.slug}`} aria-label={`${short}, ${inr(pack.price)}`}>
        {im[0] && !bad ? <img className="a" src={opt(im[0], 640)} srcSet={srcSet(im[0], [256, 384, 640, 828])} sizes="(max-width:760px) 46vw, (max-width:1100px) 31vw, 23vw" alt={alts[0] || `${short}, ${p.subtitle || ""}`} loading="lazy" decoding="async" onError={(e) => { imgFallback(e) || setBad(true); }} /> : <span className="om-ph-name" aria-hidden="true">{short}</span>}
        {im[1] && !bad2 && <img className="b" src={opt(im[1], 640)} srcSet={srcSet(im[1], [256, 384, 640, 828])} sizes="(max-width:760px) 46vw, (max-width:1100px) 31vw, 23vw" alt="" loading="lazy" decoding="async" onError={(e) => { imgFallback(e) || setBad2(true); }} />}
                {sold && <span className="om-soldtag">Sold out</span>}
        {!sold && p.badge && <span className={"om-badge b-" + p.badge}>{p.badge === "new" ? "New" : "Bestseller"}</span>}
      </Link>
      <WishButton slug={p.slug} name={short} className="card" />
      {!sold && <button className="om-plus" aria-label={`Add ${short} to bag`} onClick={quick}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg></button>}
      <div className="om-info">
        <h3 className="om-name"><Link href={`/products/${p.slug}`}>{short}</Link></h3>
        {p.subtitle && <p className="om-sub">{p.subtitle}</p>}
        {p.use_case && <p className="om-use">{p.use_case}</p>}
        {(p.tagline || p.benefits) && <p className="om-what">{p.tagline || String(p.benefits).split("\n")[0]}</p>}
        <div className="om-price"><b>{inr(pack.price)}</b>{pack.mrp > pack.price && <s>{inr(pack.mrp)}</s>}{off > 0 && <em>{off}% off</em>}{sold && <em className="sold">Sold out</em>}</div>
      </div>
    </article>
  );
}
