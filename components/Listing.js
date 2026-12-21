import Link from "next/link";
import ProductCard from "./ProductCard";

const SORTS = [["", "Featured"], ["price-asc", "Price: low to high"], ["price-desc", "Price: high to low"]];
export const sortOf = (v) => (SORTS.some(([k]) => k === (v || "")) ? v || "" : "");

// Shared shop layout: crumbs, serif title, filter chips, sort and a product grid. Used by shop, category, concern, collection and search.
export default function Listing({ crumbs = [], eyebrow, title, lede, products, categories = [], concerns = [], tags = [], active = {}, sort = "", path = "/products", emptyNote, range }) {
  const catMap = Object.fromEntries(categories.map((c) => [c.slug, c])), tagMap = Object.fromEntries(tags.map((t) => [t.slug, t]));
  const href = (o) => { const p = new URLSearchParams(); const m = { ...active, sort, ...o }; for (const [k, v] of Object.entries(m)) if (v) p.set(k, v); const s = p.toString(); return path + (s ? "?" + s : ""); };
  return (
    <div className="om-list" data-range={range || undefined}>
      <div className="f5-wrap f5-pad">
        <nav className="pd-crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link>{crumbs.map(([l, h]) => (h ? <Link key={l} href={h}>{l}</Link> : <span key={l} aria-current="page">{l}</span>))}</nav>
        <header className={"om-lh" + (range ? " ranged" : "")}>
          {eyebrow && <p className="om-eyebrow">{eyebrow}</p>}
          <h1 className="om-h1">{title}</h1>
          {lede && <p className="om-lede">{lede}</p>}
        </header>
        {(categories.length > 0 || concerns.length > 0) && (
          <div className="f5-filters">
            {categories.length > 0 && <div className="f5-fl"><span>Category</span><div>{[{ slug: "", name: "All" }, ...categories].map((c) => <Link key={c.slug} href={href({ category: c.slug })} scroll={false} className={"f5-chip2" + ((active.category || "") === c.slug ? " on" : "")} style={{ "--acc": c.accent }}>{c.name}</Link>)}</div></div>}
            {concerns.length > 0 && <div className="f5-fl"><span>Concern</span><div>{[{ slug: "", name: "All" }, ...concerns].map((c) => <Link key={c.slug} href={href({ concern: c.slug })} scroll={false} className={"f5-chip2" + ((active.concern || "") === c.slug ? " on" : "")} style={{ "--acc": c.accent }}>{c.name}</Link>)}</div></div>}
          </div>
        )}
        <div className="f5-lbar">
          <span><b>{products.length}</b> product{products.length === 1 ? "" : "s"}</span>
          <div className="sortbar" aria-label="Sort">{SORTS.map(([k, l]) => <Link key={k} href={href({ sort: k })} className={sort === k ? "on" : ""} scroll={false}>{l}</Link>)}</div>
        </div>
        {products.length ? (
          <div className="om-grid">{products.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        ) : <p className="empty-state">{emptyNote || "Nothing here yet."} <Link className="f5-link" href="/collections/all">Browse everything</Link></p>}
      </div>
    </div>
  );
}
