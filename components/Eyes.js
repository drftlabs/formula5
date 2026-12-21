"use client";
import { useId } from "react";

// The OOMPH eyes, used as the site's icon language. mood: idle | blink (loading) | down (empty bag) | look (404) | happy (order placed).
// All motion is CSS and is switched off for reduced motion (see oomph.css).
export default function Eyes({ mood = "idle", width = 96, ring = "#16130F", className = "", label = "", look = [0, 0] }) {
  const id = useId();
  const pupils = (cx) => (
    <g className="om-pupil">
      <circle cx={cx + 18} cy="94" r="26" fill="#16130F" />
      <circle cx={cx + 26} cy="86" r="6" fill="#FFF8EF" />
    </g>
  );
  const eye = (cx) => mood === "happy"
    ? <path d={`M${cx - 62} 124 A62 62 0 0 1 ${cx + 62} 124`} fill="none" stroke={ring} strokeWidth="46" strokeLinecap="round" />
    : <><circle cx={cx} cy="100" r="75" fill="#FFF8EF" stroke={ring} strokeWidth="50" />{pupils(cx)}</>;
  return (
    <svg className={`om-eyes ${mood} ${className}`} viewBox="0 0 396 200" width={width} height={(width * 200) / 396} role={label ? "img" : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : "true"} focusable="false" data-id={id} style={{ "--px": look[0], "--py": look[1] }}>
      {eye(100)}{eye(296)}
    </svg>
  );
}
