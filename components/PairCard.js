"use client";
import Link from "next/link";
import { useState } from "react";
import { useShop } from "./ShopProvider";
import { opt, pics } from "@/lib/img";
import { inr, splitName } from "@/lib/format";

// Two products for the same mess. Each is added at its own price (no extra discount), Pack of 1.
export default function PairCard({ a, b }) {
  const { add } = useShop();
  const [ok, setOk] = useState(false);
  const pk = (p) => (Array.isArray(p.packs) && p.packs[0]) || { n: 1, price: p.price };
  const both = () => { [a, b].forEach((p) => add({ ...p, price: pk(p).price }, String(pk(p).n), 1, true)); setOk(true); setTimeout(() => setOk(false), 1800); document.querySelector("[data-bag]")?.click(); };
  const sold = (p) => !Object.values(p.sizes || {}).some((n) => Number(n) > 0);
  const total = pk(a).price + pk(b).price;
  return (
    <article className="om-pair">
      <div className="om-pair-row">
        {[a, b].map((p, n) => (
          <div className="om-pair-item" data-range={p.category} key={p.id}>
            {n > 0 && <i className="om-pair-plus" aria-hidden="true">+</i>}
            <Link href={`/products/${p.slug}`} className="om-pair-ph" aria-label={p.name}>{pics(p.images)[0] ? <img src={opt(pics(p.images)[0], 384)} alt="" loading="lazy" decoding="async" /> : <span>{splitName(p.name).short}</span>}</Link>
            <b>{splitName(p.name).short}</b><em>{inr(pk(p).price)}</em>
          </div>
        ))}
      </div>
      <button className="btn om-pair-btn" disabled={sold(a) || sold(b)} onClick={both}>{ok ? "Added" : `Add both, ${inr(total)}`}</button>
    </article>
  );
}
