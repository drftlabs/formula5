"use client";
import ProductCard from "./ProductCard";
// Simple product grid: two across on phones, four on desktop.
export default function ProductGrid({ products }) {
  return <div className="om-grid">{products.map((p) => <ProductCard key={p.id} p={p} />)}</div>;
}
