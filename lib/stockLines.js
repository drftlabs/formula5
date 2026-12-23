// Kits and combos hold no stock of their own: buying one uses 1 of each product inside (pack of 1).
// stockLines() turns order items into the real product lines that stock is taken from (or put back to).
export async function stockLines(sb, items) {
  const ids = [...new Set(items.map((i) => i.id))];
  const { data } = await sb.from("products").select("id,bundle_type,bundle_items").in("id", ids);
  const by = Object.fromEntries((data || []).map((p) => [p.id, p]));
  const lines = [], slugs = new Set();
  for (const it of items) {
    const p = by[it.id];
    if (p?.bundle_type && Array.isArray(p.bundle_items) && p.bundle_items.length) for (const b of p.bundle_items) { slugs.add(b.slug); lines.push({ slug: b.slug, size: "1", qty: it.qty }); }
    else lines.push({ id: it.id, size: String(it.size), qty: it.qty });
  }
  if (!slugs.size) return lines;
  const { data: inner } = await sb.from("products").select("id,slug").in("slug", [...slugs]);
  const m = Object.fromEntries((inner || []).map((r) => [r.slug, r.id]));
  return lines.map((l) => (l.slug ? { id: m[l.slug], size: l.size, qty: l.qty } : l)).filter((l) => l.id);
}
