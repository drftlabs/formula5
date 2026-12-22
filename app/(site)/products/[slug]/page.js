import Link from "next/link";
import { notFound } from "next/navigation";
import { getProductBySlug, getProducts, getCategories, getSettings, packsOf, getProductReviews, topReviews } from "@/lib/data";
import Reviews from "@/components/Reviews";
import PdpGallery from "@/components/PdpGallery";
import PdpBuy from "@/components/PdpBuy";
import ProductGrid from "@/components/ProductGrid";
import PinCheck from "@/components/PinCheck";
import Reveal from "@/components/Reveal";
import PixelEvent from "@/components/PixelEvent";
import RecentlyViewed from "@/components/RecentlyViewed";
import { shippingCfg } from "@/lib/pricing";
import { pics } from "@/lib/img";
import { SITE_URL, splitName } from "@/lib/format";

export const dynamic = "force-dynamic";
const ASK = /^\s*(\[ask the maker\]|to be confirmed)?\s*$/i;
const lines = (t) => String(t || "").split(/\n|\|/).map((x) => x.trim()).filter(Boolean);

export async function generateMetadata({ params }) {
  const p = await getProductBySlug(params.slug);
  if (!p) return { title: "Not found" };
  const img = pics(p.images)[0];
  return { title: (p.seo_title || p.name).replace(/\s*\|\s*OOMPH\s*$/i, ""), description: p.seo_description || p.description, alternates: { canonical: `/products/${p.slug}` }, openGraph: img ? { images: [img.startsWith("/") ? SITE_URL + img : img] } : undefined };
}

export default async function ProductPage({ params, searchParams }) {
  const p = await getProductBySlug(params.slug);
  if (!p) notFound();
  const [cats, settings, rv] = await Promise.all([getCategories(), getSettings(), getProductReviews(params.slug)]);
  const cat = cats.find((c) => c.slug === p.category);
  const packs = packsOf(p), cfg = shippingCfg(settings);
  const { short } = splitName(p.name);
  const sold = Object.values(p.sizes || {}).every((n) => Number(n) <= 0);
  const all = await getProducts({ excludeId: p.id });
  const first = all.find((x) => x.slug === p.pairs_with);
  const same = all.filter((x) => x.category === p.category && x.slug !== p.pairs_with);
  const goes = [first, ...same].filter(Boolean).slice(0, 4);
  const benefits = lines(p.benefits), chips = (p.for_chips || []).filter(Boolean), top = (p.top_ingredients || []).filter(Boolean);
  const full = ASK.test(p.ingredients_raw || "") ? "" : p.ingredients_raw;
  const im = pics(p.images);
  const ld = {
    "@context": "https://schema.org", "@type": "Product", name: p.name, sku: p.sku, description: p.description, image: im.map((u) => (u.startsWith("/") ? SITE_URL + u : u)),
    brand: { "@type": "Brand", name: "OOMPH" },
    offers: { "@type": "Offer", url: `${SITE_URL}/products/${p.slug}`, priceCurrency: "INR", price: packs[0].price, availability: sold ? "https://schema.org/OutOfStock" : "https://schema.org/InStock" },
    ...(rv.count > 0 ? { aggregateRating: { "@type": "AggregateRating", ratingValue: rv.avg, reviewCount: rv.count } } : {}),
  };
  const maker = [settings.manufacturer && `Made by ${settings.manufacturer}`, settings.legal_name && `Marketed by ${[settings.legal_name, settings.address].filter(Boolean).join(", ")}`].filter(Boolean);
  const initialPack = ["2", "3"].includes(String(searchParams?.pack)) ? Number(searchParams.pack) : 1;
  return (
    <div className="om-pd" data-range={p.category}>
      <PixelEvent event="ViewContent" data={{ content_ids: [p.id], content_name: p.name, content_type: "product", value: packs[0].price, currency: "INR", items: [{ item_id: String(p.id), item_name: p.name, price: packs[0].price, quantity: 1 }] }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <div className="om-wrap"><nav className="om-crumbs om-crumbs-top" aria-label="Breadcrumb"><Link href="/collections/all">Shop</Link>{cat && <Link href={`/categories/${cat.slug}`}>{cat.name}</Link>}<span aria-current="page">{short}</span></nav></div>
      <div className="om-wrap om-pd-grid">
        <div className="om-pd-media"><PdpGallery images={p.images || []} product={p} alts={p.image_alt || []} pills={benefits} /></div>
        <div className="om-pd-info">
          {p.tagline && <p className="om-tagl">{p.tagline}</p>}
          <h1 className="om-pdname">{short}</h1>
          {p.subtitle && <p className="om-pdsub">{p.subtitle}</p>}
          {p.description && <p className="om-pdwhat">{p.description}</p>}
          <PdpBuy p={p} packs={packs} sold={sold} rating={{ avg: rv.avg, count: rv.count }} chips={chips} keyIng={p.key_ingredients || ""} top={top} net={p.net_quantity || ""} short={short} initialPack={initialPack} />
          <PinCheck days={settings.delivery_days} cod={cfg.codEnabled} etaMin={cfg.etaMin} etaMax={cfg.etaMax} />
          <div className="om-acc">
            <details><summary>What it does</summary><div><p>{p.description}</p>{benefits.length > 0 && <ul>{benefits.map((b) => <li key={b}>{b}</li>)}</ul>}{p.ideal_customer && <p><b>Good for:</b> {p.ideal_customer}</p>}</div></details>
            <details open><summary>How to use</summary><div><p>{p.how_to_use}</p></div></details>
            {p.careful && <details><summary>Careful</summary><div><p>{p.careful}</p></div></details>}
            <details><summary>What is in it</summary><div>
              {top.length > 0 && <><p><b>Key ingredients on the front</b></p><ul>{top.map((t) => <li key={t}>{t}</li>)}</ul></>}
              <p><b>Full list:</b> {full || "Full list on the pack"}</p>
            </div></details>
            <details><summary>Net quantity and maker details</summary><div>{p.net_quantity && <p><b>Net quantity:</b> {p.net_quantity}</p>}{maker.map((m) => <p key={m}>{m}</p>)}{p.sku && <p><b>SKU:</b> {p.sku}</p>}</div></details>
          </div>
        </div>
      </div>
      {goes.length > 0 && <Reveal as="section" className="om-sec"><div className="om-wrap"><h2 className="om-h2">Goes well with</h2><ProductGrid products={goes} /></div></Reveal>}
      {rv.count > 0 && <Reviews data={rv} name={short} slug={p.slug} top={topReviews(rv.list)} />}
      <RecentlyViewed slug={p.slug} />
    </div>
  );
}
