"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { opt } from "@/lib/img";
import { inr, splitName } from "@/lib/format";
import { useShop } from "./ShopProvider";

// "You may also like" inside the bag: same area first, bestsellers next. One tap adds a single pack.
export default function BagSuggest({ slugs }) {
  const { add, setDrawer } = useShop(), [items, setItems] = useState([]), key = [...new Set(slugs)].sort().join(",");
  useEffect(() => {
    if (!key) return; let off = false;
    fetch("/api/pick?like=" + encodeURIComponent(key)).then((r) => r.json()).then((d) => !off && setItems(d.items || [])).catch(() => {});
    return () => { off = true; };
  }, [key]);
  if (!items.length) return null;
  return (
    <div className="om-bs"><h4>You may also like</h4>
      <ul>{items.map((p) => { const pack = (p.packs && p.packs[0]) || { n: 1, price: p.price }; return (
        <li key={p.slug}>
          <Link href={`/products/${p.slug}`} onClick={() => setDrawer(false)}>{p.images?.[0] && <img src={opt(p.images[0], 128)} alt="" width="64" height="64" loading="lazy" />}<span><b>{splitName(p.name).short}</b><small>{inr(pack.price)}</small></span></Link>
          <button type="button" aria-label={`Add ${splitName(p.name).short}`} onClick={() => add({ ...p, price: pack.price }, String(pack.n), 1, true)}>Add</button>
        </li>); })}</ul>
    </div>
  );
}
