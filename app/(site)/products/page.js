import Listing, { sortOf } from "@/components/Listing";
import { getProducts, getCategories, getConcerns, getTags } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata = { title: "Everything for everywhere", description: "Skin and hair care for backs, thighs, pits, heels and beards. Twenty products, one job each." };

export default async function Shop({ searchParams }) {
  const sort = sortOf(searchParams.sort), category = searchParams.category || "", concern = searchParams.concern || "";
  const [products, categories, concerns, tags] = await Promise.all([getProducts({ category: category || undefined, concern: concern || undefined, sort }), getCategories(), getConcerns(), getTags()]);
  return <Listing crumbs={[["Shop"]]} eyebrow="Shop" title="Everything for everywhere" lede="One job per product. Key ingredients on the front." products={products} categories={categories} concerns={concerns} tags={tags} active={{ category, concern }} sort={sort} />;
}
