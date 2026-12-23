import Link from "next/link";
import { notFound } from "next/navigation";
import { getProductBySlug, getProducts, getCategories, getSettings, packsOf, getProductReviews, topReviews } from "@/lib/data";
import Reviews from "@/components/Reviews";
import PdpGallery from "@/components/PdpGallery";
import PdpBuy from "@/components/PdpBuy";
import ProductGrid from "@/components/ProductGrid";
import PinCheck from "@/components/PinCheck";
import ReadMore from "@/components/ReadMore";
import OfferStrip from "@/components/OfferStrip";
import Reveal from "@/components/Reveal";
import PixelEvent from "@/components/PixelEvent";
import RecentlyViewed from "@/components/RecentlyViewed";
import { serviceClient } from "@/lib/supabase/server";
import { shippingCfg } from "@/lib/pricing";
import { pics } from "@/lib/img";
import { SITE_URL, splitName } from "@/lib/format";

export const dynamic = "force-dynamic";
const ASK = /^\s*(\[ask the maker\]|to be confirmed)?\s*$/i;
const hash = (t) => [...String(t)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 11);
// "bought this week": manual (testing), or real paid orders from the last 7 days.
async function boughtThisWeek(p, st) {
  const mode = st.sales_mode || "off";
  if (mode === "manual") { const base = Number(st.sales_number) || 0; return base > 0 ? Math.max(1, Math.round(base * (0.55 + (hash(p.slug) % 90) / 100))) : 0; }
  if (mode !== "auto") return 0;
  try {
    const db = serviceClient(); if (!db) return 0;
    const { data } = await db.from("orders").select("items,status").gte("created_at", new Date(Date.now() - 7 * 86400000).toISOString()).not("status", "in", "(cancelled,pending_payment)").limit(3000);
    let n = 0; for (const o of data || []) for (const it of o.items || []) if (String(it.id) === String(p.id)) n += Number(it.qty) || 1;
    return n >= (Number(st.sales_min) || 0) ? n : 0;
  } catch { return 0; }
}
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
  const inrf = (n) => "₹" + Number(n).toLocaleString("en-IN");
  const p3 = packs.find((x) => x.n === 3), p1 = packs.find((x) => x.n === 1) || packs[0];
  const save3 = p3 && p1 ? Math.round((1 - p3.price / (p1.price * 3)) * 100) : 0;
  const offers = [
    cfg.min > 0 && { i: "+", t: "Free shipping", d: `On orders above ${inrf(cfg.min)}` },
    save3 > 0 && { i: "%", t: `Pack of 3 saves ${save3}%`, d: "Cheaper per piece" },
    cfg.online?.type === "percent" && cfg.online.value > 0 && { i: "₹", t: `${cfg.online.value}% off online`, d: "When you pay online" },
    cfg.online?.type === "flat" && cfg.online.value > 0 && { i: "₹", t: `${inrf(cfg.online.value)} off online`, d: "When you pay online" },
    cfg.codEnabled && { i: "₹", t: "Cash on delivery", d: "Pay when it arrives" },
  ].filter(Boolean).slice(0, 4);
  const steps = String(p.how_to_use || "").split(/(?<=[.!?])\s+/).map((x) => x.trim()).filter(Boolean);
  const faqs = [
    p.how_to_use && { q: `How do I use ${short}?`, a: p.how_to_use },
    p.ideal_customer && { q: "Who is it for?", a: p.ideal_customer + "." },
    p.careful && { q: "Is there anything I should know first?", a: p.careful },
    p.key_ingredients && { q: "What is in it?", a: `${p.key_ingredients}. ${full ? "Full list: " + full : "The full list is on the back of the pack."}` },
    { q: "How long does delivery take?", a: `Usually ${settings.delivery_days || "3 to 5 business days"}. Put your pin code in the box above to see the date for your area.` },
    cfg.codEnabled && { q: "Can I pay on delivery?", a: "Yes. Choose cash on delivery at checkout. You can also pay a small part online and the rest when it arrives." },
  ].filter(Boolean);
  const bought = await boughtThisWeek(p, settings);
  const statRows = settings.stats_on ? String(settings.stats_rows || "").split("\n").map((l) => l.split("|").map((x) => x.trim())).filter((r) => r[0] && r[1]).slice(0, 4).map((r, i) => { const m = r[0].match(/^(\d+)(%?)$/); if (!m || settings.stats_vary === false) return r; const v = Math.min(99, Math.max(40, Number(m[1]) + ((hash(p.slug + i) % 9) - 4))); return [v + m[2], r[1]]; }) : [];
  const initialPack = ["2", "3"].includes(String(searchParams?.pack)) ? Number(searchParams.pack) : 1;
  return (
    <div className="om-pd" data-range={p.category}>
      <PixelEvent event="ViewContent" data={{ content_ids: [p.id], content_name: p.name, content_type: "product", value: packs[0].price, currency: "INR", items: [{ item_id: String(p.id), item_name: p.name, price: packs[0].price, quantity: 1 }] }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <div className="om-wrap"><nav className="om-crumbs om-crumbs-top" aria-label="Breadcrumb"><Link href="/collections/all">Shop</Link>{cat && <Link href={`/categories/${cat.slug}`}>{cat.name}</Link>}<span aria-current="page">{short}</span></nav></div>
      <div className="om-wrap om-pd-grid">
        <div className="om-pd-media"><PdpGallery images={p.images || []} product={p} alts={p.image_alt || []} pills={benefits} /></div>
        <div className="om-pd-info">
          {bought > 0 && <p className="om-bought"><i aria-hidden="true" />{bought.toLocaleString("en-IN")}+ bought this week</p>}
          <h1 className="om-pdname">{short}</h1>
          {p.subtitle && <p className="om-pdsub">{p.subtitle}</p>}
          <ReadMore text={p.description} />
          <PdpBuy p={p} packs={packs} sold={sold} rating={{ avg: rv.avg, count: rv.count }} chips={chips} net={p.net_quantity || ""} short={short} initialPack={initialPack} />
          <PinCheck days={settings.delivery_days} cod={cfg.codEnabled} etaMin={cfg.etaMin} etaMax={cfg.etaMax} />
          <OfferStrip items={offers} />
          <div className="om-acc">
            <details open><summary>How to use</summary><div>{steps.length > 1 && steps.every((t) => t.split(" ").length >= 3) ? <ol className="om-steps">{steps.map((t, n) => <li key={n}><i>{n + 1}</i><span>{t}</span></li>)}</ol> : <p>{p.how_to_use}</p>}</div></details>
            <details><summary>Product details</summary><div>{p.tagline && <p><b>{p.tagline}</b></p>}<p>{p.description}</p>{p.net_quantity && <p><b>Net quantity:</b> {p.net_quantity}</p>}{p.careful && <p><b>Careful:</b> {p.careful}</p>}</div></details>
            <details><summary>Benefits</summary><div>{benefits.length > 0 && <ul className="om-bnf">{benefits.map((b) => <li key={b}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg><span>{b}</span></li>)}</ul>}</div></details>
            <details><summary>Ingredients</summary><div>{top.length > 0 && <ul className="om-kcards">{top.slice(0, 3).map((t) => { const m = String(t).match(/^\s*([\d.]+%)\s*(.*)$/); return <li key={t}><b>{m ? m[1] : "•"}</b><span>{m ? m[2] : t}</span></li>; })}</ul>}{p.key_ingredients && <p><b>Key:</b> {p.key_ingredients}</p>}<p><b>Full list:</b> {full || "On the back of the pack."}</p></div></details>
            <details><summary>FAQs</summary><div className="om-faqs">{faqs.map((f) => <div key={f.q}><b>{f.q}</b><p>{f.a}</p></div>)}</div></details>
            <details><summary>Additional information</summary><div>{p.net_quantity && <p><b>Net quantity:</b> {p.net_quantity}</p>}{maker.map((m) => <p key={m}>{m}</p>)}{p.sku && <p><b>SKU:</b> {p.sku}</p>}</div></details>
          </div>
          <ul className="om-claims" aria-label="Our promise">{[["Vegan", "M12 21c-5-3-8-7-8-12 4 0 7 1 8 4 1-3 4-4 8-4 0 5-3 9-8 12z"], ["Cruelty free", "M4 14c3-6 8-8 16-8-1 8-5 13-12 13M4 20c2-4 5-7 9-9"], ["Lab tested", "M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"]].map(([t, d]) => <li key={t}><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d={d} /></svg></i><span>{t}</span></li>)}</ul>
          <ul className="om-prom">{[["Key ingredients", "on the front"], ["Full list", "on the back"], ["How to use", "in one line"]].map(([a, b]) => <li key={a}><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></i><span><b>{a}</b>{b}</span></li>)}</ul>
        </div>
      </div>
      {statRows.length > 0 && <section className="om-sec om-stats"><div className="om-wrap"><h2 className="om-h2">{(settings.stats_title || "The numbers").split(" ").slice(0, -1).join(" ")} <em>{(settings.stats_title || "The numbers").split(" ").slice(-1)[0]}</em></h2><ul className="om-stat-row">{statRows.map(([n, t]) => <li key={n + t}><b>{n}</b><span>{t}</span></li>)}</ul>{settings.stats_note && !/test figures/i.test(settings.stats_note) && <p className="om-stat-note">{settings.stats_note}</p>}</div></section>}
      <div className="om-mqband" aria-hidden="true"><div className="om-mq">{[0, 1, 2].map((k) => <ul key={k} className="om-mq-row">{["vegan", "cruelty free", "lab tested", "key ingredients on the front", "full list on the back", "cash on delivery"].map((t) => <li key={t}>{t}<i /></li>)}</ul>)}</div></div>
      {goes.length > 0 && <Reveal as="section" className="om-sec"><div className="om-wrap"><h2 className="om-h2">Goes well with</h2><ProductGrid products={goes} /></div></Reveal>}
      {rv.count > 0 && <Reviews data={rv} name={short} slug={p.slug} top={topReviews(rv.list)} />}
      <RecentlyViewed slug={p.slug} />
    </div>
  );
}
