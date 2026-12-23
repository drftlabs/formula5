"use client";
import { useId } from "react";

// The OOMPH eyes, used as the site's icon language. mood: idle | blink (loading) | down (empty bag) | look (404) | happy (order placed).
// All motion is CSS and is switched off for reduced motion (see oomph.css).
export default function Eyes({ variant = "", mood = "idle", width = 96, ring = "#16130F", className = "", label = "", look = [0, 0] }) {
  const id = useId();
  const pupils = (cx) => (
    <g className="om-pupil">
      <circle cx={cx + 18} cy="94" r="26" fill="#16130F" />
      <circle cx={cx + 26} cy="86" r="6" fill="#FFF8EF" />
    </g>
  );
  const arc = (cx) => <path d={`M${cx - 62} 124 A62 62 0 0 1 ${cx + 62} 124`} fill="none" stroke={ring} strokeWidth="46" strokeLinecap="round" />;
  // Tile expressions: sleepy (half lids), squint (lids top and bottom), happy (both closed arcs), wink (one closed arc).
  const lids = (cx) => (variant === "sleepy" || variant === "squint") ? <g className="om-lids" fill="var(--c,#FF6A2C)"><rect x={cx - 92} y="0" width="184" height={variant === "squint" ? 92 : 88} /><path d={`M${cx - 80} ${variant === "squint" ? 90 : 86} H${cx + 80}`} stroke={ring} strokeWidth="14" strokeLinecap="round" />{variant === "squint" && <rect x={cx - 92} y="128" width="184" height="80" />}</g> : null;
  const eye = (cx, n = 0) => mood === "happy" || variant === "happy" || (variant === "wink" && n === 1) ? arc(cx) : variant ? <><circle cx={cx} cy="100" r="75" fill="#FFF8EF" stroke={ring} strokeWidth="50" />{pupils(cx)}{lids(cx)}</> : mood === "happy"
    ? <path d={`M${cx - 62} 124 A62 62 0 0 1 ${cx + 62} 124`} fill="none" stroke={ring} strokeWidth="46" strokeLinecap="round" />
    : <><circle cx={cx} cy="100" r="75" fill="#FFF8EF" stroke={ring} strokeWidth="50" />{pupils(cx)}</>;
  return (
    <svg className={`om-eyes ${mood} ${className}`} viewBox="0 0 396 200" width={width} height={(width * 200) / 396} role={label ? "img" : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : "true"} focusable="false" data-id={id} style={{ "--px": look[0], "--py": look[1] }}>
      {eye(100, 0)}{eye(296, 1)}
    </svg>
  );
}
