import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import { getProducts, sortBundles } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata = { title: "Kits and combos", description: "Kits with a free OOMPH pouch, and combos of two or three products that go together." };

export default async function KitsAndCombos() {
  const list = sortBundles(await getProducts({ bundles: "only" }));
  const kits = list.filter((p) => p.bundle_type === "kit"), combos = list.filter((p) => p.bundle_type === "combo");
  return (
    <div className="om-list" data-range="body">
      <div className="om-wrap om-pad">
        <nav className="pd-crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-current="page">Kits and combos</span></nav>
        <header className="om-lh ranged has-img"><picture className="om-lh-img"><source media="(min-width:760px)" srcSet="/banners/pack-of-3-desktop-with-text.jpg" /><img src="/banners/pack-of-3-phone-with-text.jpg" alt="" decoding="async" /></picture><div className="om-lh-t sr"><p className="om-eyebrow">Shop</p><h1 className="om-h1">Kits and combos</h1><p className="om-lede">Products that work together, at one price.</p></div></header>
        {kits.length > 0 && <><h2 className="om-h2 om-bund-h">Kits <small>4 products + a free OOMPH pouch</small></h2><div className="om-grid">{kits.map((p) => <ProductCard key={p.id} p={p} />)}</div></>}
        {combos.length > 0 && <><h2 className="om-h2 om-bund-h">Combos <small>2 or 3 products together</small></h2><div className="om-grid">{combos.map((p) => <ProductCard key={p.id} p={p} />)}</div></>}
        {!list.length && <p className="empty-state">Kits and combos are on their way.</p>}
      </div>
    </div>
  );
}
