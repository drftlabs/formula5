// The fields a product card needs. Used by /api/pick so cost price, barcode and the like never leave the server.
export const cardOf = (p) => ({
  id: p.id, slug: p.slug, name: p.name, subtitle: p.subtitle, price: p.price, compare_price: p.compare_price,
  images: [...(p.images || [])].slice(0, 2), image_alt: p.image_alt, category: p.category, sizes: p.sizes, packs: p.packs,
  badge: p.badge || "", use_case: p.use_case, tagline: p.tagline, for_chips: p.for_chips, bundle_type: p.bundle_type, featured: !!p.featured,
});
