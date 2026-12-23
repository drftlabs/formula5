"use client";
import { useEffect, useRef } from "react";
// A short burst of confetti when an order goes through. Skipped for people who prefer less motion.
export default function Confetti() {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current; if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cols = ["#FF6A2C", "#C590F8", "#F6D04D", "#8FD3E8", "#F58FB1", "#BEDB72", "#FFF9F1"];
    for (let k = 0; k < 44; k++) {
      const s = document.createElement("i");
      s.style.cssText = `left:${Math.random() * 100}%;background:${cols[k % cols.length]};--dx:${(Math.random() - 0.5) * 160}px;--r:${Math.random() * 720 - 360}deg;animation-delay:${Math.random() * 0.5}s;animation-duration:${2.2 + Math.random() * 1.4}s;width:${6 + Math.random() * 6}px;height:${10 + Math.random() * 8}px`;
      el.appendChild(s);
    }
    const t = setTimeout(() => { el.innerHTML = ""; }, 4600); return () => clearTimeout(t);
  }, []);
  return <div className="om-confetti" ref={ref} aria-hidden="true" />;
}
