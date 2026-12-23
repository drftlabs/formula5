"use client";
import Link from "next/link";
import { useRef } from "react";
import Eyes from "./Eyes";

// Category tile: tilts toward the pointer and the eyes follow the finger or cursor.
export default function Tile({ href, range, title, text, variant = "", look = [0, 0] }) {
  const a = useRef(), eyes = useRef();
  const move = (e) => {
    const el = a.current; if (!el) return;
    const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    if (e.pointerType !== "touch") { el.style.setProperty("--rx", (-y * 7).toFixed(2) + "deg"); el.style.setProperty("--ry", (x * 9).toFixed(2) + "deg"); }
    const sv = eyes.current?.querySelector("svg"); if (!sv) return;
    const er = sv.getBoundingClientRect(), dx = e.clientX - (er.left + er.width / 2), dy = e.clientY - (er.top + er.height / 2), d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 120) * 14;
    sv.style.setProperty("--px", ((dx / d) * k).toFixed(1)); sv.style.setProperty("--py", ((dy / d) * k).toFixed(1));
  };
  const rest = () => {
    const el = a.current; if (!el) return;
    el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg");
    const sv = eyes.current?.querySelector("svg"); if (sv) { sv.style.setProperty("--px", look[0]); sv.style.setProperty("--py", look[1]); }
  };
  return (
    <Link ref={a} href={href} className="om-tile" data-range={range} onPointerMove={move} onPointerLeave={rest} onPointerUp={rest} onPointerCancel={rest}>
      <span className="om-tile-eyes" ref={eyes}><Eyes width={88} look={look} variant={variant} /></span>
      <b>{title}</b><span className="om-tile-t">{text}</span>
    </Link>
  );
}
