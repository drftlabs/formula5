"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useWish } from "./Wish";
import ProductGrid from "./ProductGrid";

export default function WishlistView() {
  const { list } = useWish(), [items, setItems] = useState(null), key = list.join(",");
  useEffect(() => {
    if (!key) { setItems([]); return; }
    fetch("/api/pick?slugs=" + encodeURIComponent(key)).then((r) => r.json()).then((d) => setItems(d.items || [])).catch(() => setItems([]));
  }, [key]);
  return (
    <section className="om-sec"><div className="om-wrap">
      <h1 className="om-h2">Your <em>wishlist.</em></h1>
      {items === null ? <p className="om-sub">Loading…</p> : items.length ? <ProductGrid products={items} /> : <div className="om-empty"><p>Nothing saved yet. Tap the heart on anything you like.</p><Link className="btn" href="/collections/all">Shop everything</Link></div>}
    </div></section>
  );
}
