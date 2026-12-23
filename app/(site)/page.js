import HeroSlider from "@/components/HeroSlider";
import Link from "next/link";
import { getCategories, getProducts, getReviews, sortBundles } from "@/lib/data";
import { PROBLEMS } from "@/lib/problems";
import ProductGrid from "@/components/ProductGrid";
import PairCard from "@/components/PairCard";
import Tile from "@/components/Tile";
import Reveal from "@/components/Reveal";
import Newsletter from "@/components/Newsletter";
import { Stars } from "@/components/Star";

export const dynamic = "force-dynamic";

const START = ["back-facial", "chafe-off", "body-buff", "happy-curls", "pore-blur", "slick-bun-oil", "soft-pits", "soft-beard"];
const PAIRS = [["back-facial", "back-sweat-off"], ["happy-curls", "colour-crush-shampoo"], ["pore-blur", "t-zone-mask"]];
const TILE = { body: "Skin with a bit of oomph.", hair: "Hair that behaves.", face: "Face things.", beard: "Less scratch.", feet: "The far ends of you.", shave: "Close, calm, done." };
const VARIANT = { body: "", hair: "happy", face: "sleepy", beard: "squint", feet: "", shave: "wink" };
const LOOK = [[-9, -4], [9, -6], [-6, 8], [10, 6], [0, 10]];

export default async function Home() {
  const [categories, all, reviews, bund] = await Promise.all([getCategories(), getProducts(), getReviews(), getProducts({ bundles: "only" })]);
  const bundles = sortBundles(bund).slice(0, 4);
  const by = Object.fromEntries(all.map((p) => [p.slug, p]));
  const start = START.map((s) => by[s]).filter(Boolean);
  const pairs = PAIRS.map(([a, b]) => [by[a], by[b]]).filter(([a, b]) => a && b);
  return (
    <>
      <HeroSlider />

      <Reveal as="section" className="om-sec" id="ranges" aria-labelledby="h-ranges">
        <div className="om-wrap">
          <h2 className="om-h2" id="h-ranges">What needs help?</h2>
          <div className="om-tiles">
            {categories.map((c, i) => (
              <Tile key={c.id} href={`/categories/${c.slug}`} range={c.slug} look={LOOK[i % 5]} variant={VARIANT[c.slug] || ""} title={({ body: "Body", hair: "Hair", face: "Face", beard: "Beard", feet: "Feet", shave: "Shave" })[c.slug] || c.name} text={TILE[c.slug] || c.description} />
            ))}
          </div>
        </div>
      </Reveal>

      <Reveal as="section" className="om-sec" aria-labelledby="h-start">
        <div className="om-wrap">
          <h2 className="om-h2" id="h-start">Start with these</h2>
          <ProductGrid products={start} />
        </div>
      </Reveal>

      <Reveal as="section" className="om-sec om-problems" id="problems" aria-labelledby="h-prob" data-range="body">
        <div className="om-wrap">
          <h2 className="om-h2" id="h-prob">Pick your problem</h2>
          <div className="om-chips om-mqc" aria-label="Problems we fix">
            {[0, 1].map((r) => { const l = PROBLEMS.filter((c) => by[c.product]).filter((_, n) => n % 2 === r); return (
              <div className={"om-mqc-row" + (r ? " rev" : "")} key={r}><div className="om-mqc-t">{[0, 1].map((k) => <span className="om-mqc-g" key={k} aria-hidden={k ? "true" : undefined}>{l.map((c) => <Link key={c.slug} href={`/products/${c.product}`} tabIndex={k ? -1 : undefined} data-range={by[c.product].category}>{c.label}</Link>)}</span>)}</div></div>
            ); })}
          </div>
        </div>
      </Reveal>

      {bundles.length > 0 ? <Reveal as="section" className="om-sec om-combos" id="combos" aria-labelledby="h-combos">
        <div className="om-wrap">
          <div className="om-sec-head"><h2 className="om-h2" id="h-combos">Kits and combos</h2><Link className="om-link" href="/kits-and-combos">See all</Link></div>
          <ProductGrid products={bundles} />
        </div>
      </Reveal> : <section className="om-combos" id="combos" aria-hidden="true" />}

      {reviews.length > 0 && <Reveal as="section" className="om-sec" aria-labelledby="h-rev">
        <div className="om-wrap">
          <h2 className="om-h2" id="h-rev">What people say</h2>
          <div className="om-revs">{reviews.map((r) => <article key={r.id} className="om-rev"><Stars value={r.rating} /><h3>{r.title}</h3><p>{r.body}</p><small>{r.name}</small></article>)}</div>
        </div>
      </Reveal>}

      <section className="om-news" data-range="body" aria-labelledby="h-news">
        <div className="om-wrap om-news-in">
          <div><h2 className="om-h2" id="h-news">Get the good stuff first.</h2><p>New drops, no spam, no lectures.</p></div>
          <Newsletter />
        </div>
      </section>
    </>
  );
}
