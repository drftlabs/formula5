"use client";
import { useEffect, useRef } from "react";

// Stacked OOMPH logo, inlined so the pupils can follow the mouse (up to 4px, desktop only, off for reduced motion).
// compact = eyes only (used when the header shrinks on scroll). Geometry is the supplied logo, unchanged.
export default function Logo({ width = 92, compact = false, ink = "#16130F", follow = false }) {
  const svg = useRef();
  useEffect(() => {
    if (!follow || typeof window === "undefined") return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const el = svg.current; if (!el) return;
    let raf = 0;
    const move = (e) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect(), k = 396 / (r.width || 92); // px to svg units
        el.querySelectorAll("[data-eye]").forEach((g) => {
          const cx = r.left + (Number(g.dataset.eye) / 396) * r.width, cy = r.top + (100 / 396) * r.width;
          const dx = e.clientX - cx, dy = e.clientY - cy, d = Math.hypot(dx, dy) || 1, m = Math.min(4, d / 12);
          g.style.transform = `translate(${(dx / d) * m * k}px, ${(dy / d) * m * k}px)`;
        });
      });
    };
    addEventListener("pointermove", move, { passive: true });
    return () => { removeEventListener("pointermove", move); cancelAnimationFrame(raf); };
  }, [follow]);
  const eye = (cx) => (
    <g>
      <circle cx={cx} cy="100" r="75" fill="#FFF8EF" stroke={ink} strokeWidth="50" />
      <g data-eye={cx} style={{ transition: "transform .12s ease-out" }}>
        <circle cx={cx + 18} cy="94" r="26" fill="#16130F" /><circle cx={cx + 26} cy="86" r="6" fill="#FFF8EF" />
      </g>
    </g>
  );
  const h = compact ? 200 : 356;
  return (
    <svg ref={svg} className="om-logo-svg" viewBox={`0 0 396 ${h}`} width={width} height={(width * h) / 396} role="img" aria-label="OOMPH">
      {eye(100)}{eye(296)}
      {!compact && <g transform="translate(0 209) scale(0.7320) translate(-410 0)"><g fill="none" stroke={ink} strokeWidth="50" strokeLinecap="round" strokeLinejoin="round"><path d="M435 175V25L515 120L595 25V175" /><path d="M659 175V25H715A47 47 0 0 1 715 119H659" /><path d="M826 25V175M926 25V175M826 100H926" /></g></g>}
    </svg>
  );
}
