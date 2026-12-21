import Link from "next/link";
import { getCategories, getProducts, getReviews } from "@/lib/data";
import { PROBLEMS } from "@/lib/problems";
import ProductGrid from "@/components/ProductGrid";
import PairCard from "@/components/PairCard";
import Eyes from "@/components/Eyes";
import Reveal from "@/components/Reveal";
import Newsletter from "@/components/Newsletter";
import { Stars } from "@/components/Star";

export const dynamic = "force-dynamic";

const START = ["back-facial", "chafe-off", "body-buff", "happy-curls", "pore-blur", "slick-bun-oil", "soft-pits", "soft-beard"];
const PAIRS = [["back-facial", "back-sweat-off"], ["happy-curls", "colour-crush-shampoo"], ["pore-blur", "t-zone-mask"]];
const TILE = { body: "Skin with a bit of oomph.", hair: "Hair that behaves.", face: "Face things.", beard: "Less scratch.", feet: "The far ends." };
const LOOK = [[-9, -4], [9, -6], [-6, 8], [10, 6], [0, 10]];

export default async function Home() {
  const [categories, all, reviews] = await Promise.all([getCategories(), getProducts(), getReviews()]);
  const by = Object.fromEntries(all.map((p) => [p.slug, p]));
  const start = START.map((s) => by[s]).filter(Boolean);
  const pairs = PAIRS.map(([a, b]) => [by[a], by[b]]).filter(([a, b]) => a && b);
  return (
    <>
      <section className="om-hero" aria-label="OOMPH">
        <div className="om-wrap om-hero-top">
          <h1 className="om-hero-h">Your back called. It wants a facial.</h1>
          <div className="om-hero-copy">
            <p>Skin and hair care for the bits everyone has and nobody talks about.</p>
            <div className="om-hero-cta"><Link className="btn" href="/collections/all">Shop the launch 20</Link><a className="btn alt" href="#problems">Find my fix</a></div>
          </div>
        </div>
        <img className="om-hero-img" src="/hero/group.jpg" width="1600" height="1000" alt="Five OOMPH products on an orange set" fetchPriority="high" decoding="async" />
      </section>

      <Reveal as="section" className="om-sec" id="ranges" aria-labelledby="h-ranges">
        <div className="om-wrap">
          <h2 className="om-h2" id="h-ranges">What needs help?</h2>
          <div className="om-tiles">
            {categories.map((c, i) => (
              <Link key={c.id} href={`/categories/${c.slug}`} className="om-tile" data-range={c.slug}>
                <Eyes width={88} look={LOOK[i % 5]} />
                <b>{({ body: "Body", hair: "Hair", face: "Face", beard: "Beard", feet: "Feet" })[c.slug] || c.name}</b><span>{TILE[c.slug] || c.description}</span>
              </Link>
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
          <div className="om-chips">{PROBLEMS.filter((c) => by[c.product]).map((c) => <Link key={c.slug} href={`/products/${c.product}`} data-range={by[c.product].category}>{c.label}</Link>)}</div>
        </div>
      </Reveal>

      {pairs.length > 0 && <Reveal as="section" className="om-sec" aria-labelledby="h-pairs">
        <div className="om-wrap">
          <h2 className="om-h2" id="h-pairs">Two for the same mess</h2>
          <div className="om-pairs">{pairs.map(([a, b]) => <PairCard key={a.id} a={a} b={b} />)}</div>
        </div>
      </Reveal>}

      <section className="om-promise" aria-label="What is in it">
        <div className="om-wrap"><h2 className="sr">What is in it</h2><ul><li>Key ingredients on the front</li><li>Full list on the back</li><li>How to use in one line</li><li>COD available</li></ul></div>
      </section>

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
