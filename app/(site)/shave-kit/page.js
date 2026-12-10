import { getProducts, getSettings, getProductReviews, packsOf } from "@/lib/data";
import { notFound } from "next/navigation";
import { shippingCfg } from "@/lib/pricing";
import { SITE_URL } from "@/lib/format";
import Reviews from "@/components/Reviews";
import HeroVideo from "@/components/HeroVideo";
import ShaveKitClient from "@/components/ShaveKitClient";
import { HERO, HERO_IMAGE, KIT_ORDER, KIT_SLUGS, REFILL_SLUG, ITEMS, WHY, FAQ } from "@/lib/kits/shaveKit";
import { inr } from "@/lib/format";
import "./shave-kit.css";

export const dynamic = "force-dynamic";

const TITLE = "Formula5 Shave Kits: Premium & Starter | The complete shave";
const DESC = "Safety razor, brush, blades and Formula5 skin care in one travel pouch. Choose the 7-step Premium ritual or the 4-step Starter quick shave.";

async function load() {
  const all = await getProducts();
  const by = Object.fromEntries(all.map((p) => [p.slug, p]));
  return { all, by };
}

export async function generateMetadata({ searchParams }) {
  const { by } = await load();
  const premium = by[KIT_SLUGS.premium];
  const img = premium?.images?.[0];
  const url = `${SITE_URL}/shave-kit`;
  return {
    title: TITLE, description: DESC, alternates: { canonical: url },
    openGraph: { title: TITLE, description: DESC, url, images: img ? [img.startsWith("http") ? img : SITE_URL + img] : undefined },
  };
}

export default async function ShaveKitPage({ searchParams }) {
  const { all, by } = await load();
  const [settings, ...rvs] = await Promise.all([getSettings(), ...KIT_ORDER.map((k) => getProductReviews(KIT_SLUGS[k]))]);
  const cfg = shippingCfg(settings);

  // kits: every number comes from the DB row
  const kits = {};
  KIT_ORDER.forEach((key, n) => {
    const p = by[KIT_SLUGS[key]]; if (!p) return;
    const pk = packsOf(p)[0], rv = rvs[n];
    kits[key] = {
      id: p.id, slug: p.slug, name: p.name, price: pk.price, mrp: pk.mrp || p.compare_price || pk.price, images: (p.images || []).filter(Boolean),
      sold: Object.values(p.sizes || {}).every((v) => Number(v) <= 0), rating: { avg: rv.avg, count: rv.count },
    };
  });
  if (!Object.keys(kits).length) notFound();
  const q = String(searchParams?.kit || "").toLowerCase();
  const initial = kits[q] ? q : kits.premium ? "premium" : Object.keys(kits)[0];

  // links to a product's own page only if that product exists
  const links = {}; for (const id of Object.keys(ITEMS)) links[id] = ITEMS[id].slug && by[ITEMS[id].slug] ? ITEMS[id].slug : null;
  const rf = by[REFILL_SLUG]; const refill = rf ? { slug: rf.slug, price: packsOf(rf)[0].price } : null;

  // reviews: approved only, both kits together. Hidden when there are none.
  const list = rvs.flatMap((r) => r.list).sort((a, b) => String(b.created_at || b.date || "").localeCompare(String(a.created_at || a.date || "")));
  const rv = { list, count: list.length, avg: list.length ? Math.round((list.reduce((t, r) => t + r.rating, 0) / list.length) * 10) / 10 : 0 };

  const ld = Object.entries(kits).map(([key, x]) => {
    const r = rvs[KIT_ORDER.indexOf(key)];
    return {
      "@context": "https://schema.org", "@type": "Product", name: x.name, image: x.images.map((s) => (s.startsWith("http") ? s : SITE_URL + s)),
      brand: { "@type": "Brand", name: "Formula 5" }, sku: x.slug,
      offers: { "@type": "Offer", price: x.price, priceCurrency: "INR", availability: x.sold ? "https://schema.org/OutOfStock" : "https://schema.org/InStock", url: `${SITE_URL}/shave-kit?kit=${key}` },
      ...(r.count > 0 ? { aggregateRating: { "@type": "AggregateRating", ratingValue: r.avg, reviewCount: r.count } } : {}),
    };
  });
  const per = WHY.perShaveKit != null && WHY.perShaveCartridge != null;

  return (
    <div className="sk">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />

      {/* 3.1 hero */}
      <header className="sk-hero">
        <img className="sk-hero-img" src={HERO_IMAGE} alt="Formula5 shave kit: face scrub, pre-shave oil, brush, gel, safety razor, after shave balm and travel pouch" width="1400" height="788" fetchPriority="high" />
        <div className="sk-wrap sk-hero-in">
          <p className="sk-eyebrow">{HERO.label}</p>
          <h1>{HERO.title}</h1>
          <p className="sk-ed">{HERO.editorial}</p>
          <p className="sk-sub">{HERO.sub}</p>
          <HeroVideo url={settings.hero_video} placeholder={process.env.NODE_ENV !== "production"} />
          <a className="sk-btn" href="#kits">{HERO.cta}</a>
          <span className="sk-swoosh" aria-hidden="true" />
        </div>
      </header>

      <ShaveKitClient kits={kits} initial={initial}
        trust={{ min: cfg.min || 0, cod: cfg.codEnabled, days: settings.delivery_days || "" }}
        links={links} refill={refill} showPlaceholders={process.env.NODE_ENV !== "production"} />

      {/* 3.8 why a safety razor */}
      <section className="sk-sec" aria-label="Why a safety razor">
        <div className="sk-wrap">
          <p className="sk-eyebrow">The case</p><h2 className="sk-h2">Why a safety razor</h2><span className="sk-swoosh" aria-hidden="true" />
          <div className="sk-why">
            {WHY.cards.map((c, n) => (
              <article key={c.title} className="sk-w">
                <b>{n === 1 && per ? `${inr(WHY.perShaveKit)} per shave vs ${inr(WHY.perShaveCartridge)} with cartridges` : c.title}</b>
                <p>{c.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 3.9 reviews (approved only; none = section hidden) */}
      {rv.count > 0 && <div className="sk-rv"><Reviews data={rv} name="the Formula5 shave kits" /></div>}

      {/* 3.10 FAQ */}
      <section className="sk-sec" aria-label="Frequently asked questions">
        <div className="sk-wrap sk-narrow">
          <p className="sk-eyebrow">FAQ</p><h2 className="sk-h2">Questions, answered</h2><span className="sk-swoosh" aria-hidden="true" />
          <div className="sk-faq">
            {FAQ.map((f) => <details key={f.q}><summary>{f.q}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg></summary><p>{f.a}</p></details>)}
          </div>
        </div>
      </section>
    </div>
  );
}
