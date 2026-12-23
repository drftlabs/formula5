"use client";
import { useEffect, useRef } from "react";
import ProductCard from "./ProductCard";
// Simple product grid: two across on phones, four on desktop. Cards slide in one after another as they scroll into view.
export default function ProductGrid({ products }) {
  const ref = useRef();
  useEffect(() => {
    const g = ref.current; if (!g) return;
    const cards = [...g.children];
    if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) { cards.forEach((c) => c.classList.add("in")); return; }
    g.classList.add("js");
    const io = new IntersectionObserver((es) => {
      let n = 0;
      es.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left).forEach((e) => {
        e.target.style.setProperty("--i", Math.min(n++, 7)); e.target.classList.add("in"); io.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.05 });
    cards.forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, [products]);
  return <div className="om-grid" ref={ref}>{products.map((p) => <ProductCard key={p.id} p={p} />)}</div>;
}
