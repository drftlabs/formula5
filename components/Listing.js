import Link from "next/link";
import ProductCard from "./ProductCard";
import FilterDrawer from "./FilterDrawer";
import Eyes from "./Eyes";

const SORTS = [["", "Featured"], ["price-asc", "Price: low to high"], ["price-desc", "Price: high to low"]];
export const sortOf = (v) => (SORTS.some(([k]) => k === (v || "")) ? v || "" : "");

// Shared shop layout: crumbs, serif title, filter chips, sort and a product grid. Used by shop, category, concern, collection and search.
export default function Listing({ crumbs = [], eyebrow, title, lede, products, categories = [], concerns = [], tags = [], active = {}, sort = "", path = "/products", emptyNote, range, banner, bannerMobile }) {
  const catMap = Object.fromEntries(categories.map((c) => [c.slug, c])), tagMap = Object.fromEntries(tags.map((t) => [t.slug, t]));
  const href = (o) => { const p = new URLSearchParams(); const m = { ...active, sort, ...o }; for (const [k, v] of Object.entries(m)) if (v) p.set(k, v); const s = p.toString(); return path + (s ? "?" + s : ""); };
  return (
    <div className="om-list" data-range={range || undefined}>
      <div className="om-wrap om-pad">
        <nav className="pd-crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link>{crumbs.map(([l, h]) => (h ? <Link key={l} href={h}>{l}</Link> : <span key={l} aria-current="page">{l}</span>))}</nav>
        <header className={"om-lh" + (range ? " ranged" : "") + (banner ? " has-img" : "")}>
          {banner && <picture className="om-lh-img"><source media="(min-width:760px)" srcSet={banner} /><img src={bannerMobile || banner} alt="" decoding="async" /></picture>}
          {range && !banner && <span className="om-lh-eyes" aria-hidden="true"><Eyes width={150} look={[8, -4]} /></span>}
          <div className={"om-lh-t" + (banner ? " sr" : "")}>
            {eyebrow && <p className="om-eyebrow">{eyebrow}</p>}
            <h1 className="om-h1">{title}</h1>
            {lede && <p className="om-lede">{lede}</p>}
          </div>
        </header>
        <div className="om-lbar">
          {(categories.length > 0 || concerns.length > 0) && <FilterDrawer count={(active.category ? 1 : 0) + (active.concern ? 1 : 0)} groups={[
            categories.length > 0 && { title: "Category", items: [{ slug: "", name: "All" }, ...categories].map((c) => ({ label: c.name, href: href({ category: c.slug }), on: (active.category || "") === c.slug })) },
            concerns.length > 0 && { title: "Concern", items: [{ slug: "", name: "All" }, ...concerns].map((c) => ({ label: c.name, href: href({ concern: c.slug }), on: (active.concern || "") === c.slug })) },
          ].filter(Boolean)} />}
          <span className="om-count-t"><b>{products.length}</b> product{products.length === 1 ? "" : "s"}</span>
          <div className="sortbar" aria-label="Sort">{SORTS.map(([k, l]) => <Link key={k} href={href({ sort: k })} className={sort === k ? "on" : ""} scroll={false}>{l}</Link>)}</div>
        </div>
        {products.length ? (
          <div className="om-grid">{products.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        ) : <p className="empty-state">{emptyNote || "Nothing here yet."} <Link className="om-link" href="/collections/all">Browse everything</Link></p>}
      </div>
    </div>
  );
}
