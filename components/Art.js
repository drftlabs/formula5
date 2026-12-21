"use client";
import { useState } from "react";
import Bottle from "./Bottle";
import { opt, srcSet, pics } from "@/lib/img";
// Pack shot for one product: the real photo when there is one (falls back to the drawn pack if it can't load).
export function Shot({ p, scale }) {
  const [bad, setBad] = useState(false);
  const src = pics(p.images)[0];
  if (!src || bad) return <Bottle product={p} scale={scale} />;
  return <div className="om-artimg" style={{ "--sc": scale }}><img src={opt(src, 640)} srcSet={srcSet(src, [256, 384, 640])} sizes="(max-width:760px) 45vw, 300px" alt="" loading="lazy" decoding="async" onError={() => setBad(true)} /></div>;
}
// Arch, podium and floating orbs with the pack(s) standing on it.
export default function Art({ items = [], className = "" }) {
  const n = items.length;
  return (
    <div className={"om-artbox " + className} aria-hidden="true">
      <i className="om-arch" /><i className="om-orb o1" /><i className="om-orb o2" /><i className="om-orb o3" />
      <div className="om-artrow">{items.slice(0, 3).map((p, k) => <Shot key={p.id} p={p} scale={n === 1 ? 1.25 : k === 1 && n === 3 ? 1.1 : 0.92} />)}</div>
      <i className="om-pod" />
    </div>
  );
}
