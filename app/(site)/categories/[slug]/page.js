import { notFound } from "next/navigation";
import Listing, { sortOf } from "@/components/Listing";
import { getProducts, getCategories, getConcerns, getTags } from "@/lib/data";

export const dynamic = "force-dynamic";
const IMG = { hair: "hair" }; // categories that have a banner picture in /public/banners; the rest get a colour banner
export async function generateMetadata({ params }) {
  const c = (await getCategories()).find((x) => x.slug === params.slug);
  return c ? { title: `${c.name}: ${c.description}`, description: c.description } : { title: "Category" };
}
export default async function Category({ params, searchParams }) {
  const [categories, concerns, tags] = await Promise.all([getCategories(), getConcerns(), getTags()]);
  const cat = categories.find((c) => c.slug === params.slug); if (!cat) notFound();
  const sort = sortOf(searchParams.sort), concern = searchParams.concern || "";
  const products = await getProducts({ category: cat.slug, concern: concern || undefined, sort });
  return <Listing range={cat.slug} banner={IMG[cat.slug] ? `/banners/${IMG[cat.slug]}-desktop-with-text.jpg` : cat.banner || undefined} bannerMobile={IMG[cat.slug] ? `/banners/${IMG[cat.slug]}-phone-with-text.jpg` : cat.banner_mobile || undefined} crumbs={[["Shop", "/collections/all"], [cat.name]]} eyebrow={cat.name} title={cat.description || cat.name} lede="" products={products} categories={categories} concerns={concerns} tags={tags} active={{ concern }} sort={sort} path={`/categories/${cat.slug}`} emptyNote="No products in this category yet." />;
}
