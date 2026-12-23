import { getProducts } from "@/lib/data";
import { PROBLEMS } from "@/lib/problems";
import FindMyFix from "@/components/FindMyFix";

export const dynamic = "force-dynamic";
export const metadata = { title: "Find my fix", description: "Three quick questions. One product that fits." };

export default async function Page() {
  const all = await getProducts();
  const by = Object.fromEntries(all.map((p) => [p.slug, p]));
  const problems = PROBLEMS.filter((c) => by[c.product]).map((c) => ({ label: c.label, slug: c.product, range: by[c.product].category, name: by[c.product].name, sub: by[c.product].subtitle || "", price1: by[c.product].price, image: (by[c.product].images || [])[0] || "" }));
  return <FindMyFix problems={problems} />;
}
