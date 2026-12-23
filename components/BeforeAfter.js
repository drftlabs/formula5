"use client";
import { useRef, useState } from "react";
// Drag-to-compare slider. Only shown for products listed in lib/beforeAfter.js (real, consented photos only).
export default function BeforeAfter({ before, after, note = "Photos shared with consent. Results vary.", days }) {
  const [x, setX] = useState(50), box = useRef();
  const set = (cx) => { const r = box.current.getBoundingClientRect(); setX(Math.max(0, Math.min(100, ((cx - r.left) / r.width) * 100))); };
  return (
    <section className="om-sec om-ba" aria-label="Before and after">
      <div className="om-wrap">
        <h2 className="om-h2">Before and <em>after.</em></h2>
        <div className="om-ba-box" ref={box} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); set(e.clientX); }} onPointerMove={(e) => e.buttons && set(e.clientX)} style={{ "--x": x + "%" }}>
          <img src={after} alt="After" draggable="false" loading="lazy" />
          <img className="b" src={before} alt="Before" draggable="false" loading="lazy" />
          <span className="om-ba-l">Before</span><span className="om-ba-r">After{days ? `, ${days} days` : ""}</span>
          <i className="om-ba-h" aria-hidden="true"><b /></i>
          <input type="range" min="0" max="100" value={Math.round(x)} onChange={(e) => setX(+e.target.value)} aria-label="Compare before and after" />
        </div>
        <p className="om-ba-n">{note}</p>
      </div>
    </section>
  );
}
