"use client";
import { useEffect, useRef } from "react";

// Stacked OOMPH logo, inlined so the pupils can follow the mouse (up to 4px, desktop only, off for reduced motion).
// compact = eyes only (used when the header shrinks on scroll). Geometry is the supplied logo, unchanged.
export default function Logo({ width = 92, compact = false, ink = "#FF6A2C", follow = false, alive = false }) {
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
  // Every 2.6 seconds the eyes do a different move, then settle back. Every 3rd move is a wink.
  useEffect(() => {
    if (!alive || typeof window === "undefined" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = svg.current; if (!el) return;
    const MOVES = [[-16, 0, -16, 0], [16, 0, 16, 0], [0, -14, 0, -14], [0, 14, 0, 14], [-14, -12, -14, -12], [14, -12, 14, -12], [14, 6, -14, 6], [-14, 12, -14, 12], [10, -14, 10, 14]];
    let n = 0, last = -1, t1, t2;
    const pupils = () => el.querySelectorAll("[data-eye]"), lids = () => el.querySelectorAll("[data-lid]");
    const reset = () => { pupils().forEach((g) => { g.style.transition = "transform .3s ease-out"; g.style.transform = ""; }); lids().forEach((g) => { g.style.transform = ""; }); };
    const step = () => {
      n++;
      if (n % 3 === 0) {
        const w = lids()[1]; if (w) w.style.transform = "scaleY(.08)";
        t2 = setTimeout(reset, 700);
      } else {
        let i; do { i = Math.floor(Math.random() * MOVES.length); } while (i === last); last = i;
        const m = MOVES[i];
        pupils().forEach((g, k) => { g.style.transition = "transform .35s ease-in-out"; g.style.transform = `translate(${m[k * 2]}px, ${m[k * 2 + 1]}px)`; });
        t2 = setTimeout(reset, 1300);
      }
    };
    const iv = setInterval(step, 2600);
    // both eyes blink now and then
    const bl = setInterval(() => { lids().forEach((g) => { g.style.transform = "scaleY(.1)"; }); setTimeout(() => lids().forEach((g) => { g.style.transform = ""; }), 150); }, 3700);
    return () => { clearInterval(bl); clearInterval(iv); clearTimeout(t1); clearTimeout(t2); };
  }, [alive]);
  const eye = (cx) => (
    <g data-lid style={{ transformOrigin: `${cx}px 100px`, transition: "transform .15s ease-in-out" }}>
      <circle cx={cx} cy="100" r="75" fill="#FFF8EF" stroke={ink} strokeWidth="50" />
      <g data-eye={cx} style={{ transition: "transform .12s ease-out" }}>
        <circle cx={cx + 18} cy="94" r="26" fill="#16130F" /><circle cx={cx + 26} cy="86" r="6" fill="#FFF8EF" />
      </g>
    </g>
  );
  const h = compact ? 200 : 356;
  return (
    <svg ref={svg} className={"om-logo-svg" + (alive ? " alive" : "")} viewBox={`0 0 396 ${h}`} width={width} height={(width * h) / 396} role="img" aria-label="OOMPH">
      {eye(100)}{eye(296)}
      {!compact && <g transform="translate(0 209) scale(0.7320) translate(-410 0)"><g fill="none" stroke={ink} strokeWidth="50" strokeLinecap="round" strokeLinejoin="round"><path d="M435 175V25L515 120L595 25V175" /><path d="M659 175V25H715A47 47 0 0 1 715 119H659" /><path d="M826 25V175M926 25V175M826 100H926" /></g></g>}
    </svg>
  );
}
