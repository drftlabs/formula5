"use client";
import { useEffect, useRef, useState } from "react";
// Counts the first number in the text up from zero when it scrolls into view. "68%" -> 0% ... 68%, "10 min" -> 0 min ... 10 min.
export default function CountUp({ text, ms = 1100, as: Tag = "span", ...rest }) {
  const m = String(text).match(/^(\D*)([\d,.]+)(.*)$/);
  const ref = useRef(), [v, setV] = useState(null);
  useEffect(() => {
    if (!m || !("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const end = parseFloat(m[2].replace(/,/g, "")), dec = (m[2].split(".")[1] || "").length; if (!isFinite(end)) return;
    setV(0);
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return; io.disconnect();
      const t0 = performance.now(), tick = (t) => { const k = Math.min(1, (t - t0) / ms), eased = 1 - Math.pow(1 - k, 3); setV(+(end * eased).toFixed(dec)); if (k < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }, { threshold: 0.6 });
    io.observe(ref.current); return () => io.disconnect();
  }, [text]); // eslint-disable-line
  if (!m) return <Tag {...rest}>{text}</Tag>;
  const shown = v === null ? m[2] : (m[2].includes(",") ? Number(v).toLocaleString("en-IN") : m[2].includes(".") ? Number(v).toFixed((m[2].split(".")[1] || "").length) : String(Math.round(v)));
  return <Tag ref={ref} {...rest}>{m[1]}{shown}{m[3]}</Tag>;
}
