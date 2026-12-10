"use client";
import { useEffect, useRef, useState } from "react";
import { opt, srcSet } from "@/lib/img";
import { imgStyle } from "@/lib/kits/shaveKit";

// Auto-rotating crossfade gallery for the shave-kit page.
// Autoplay 4s, loops. Pauses on hover, touch / swipe / key use and when the tab is hidden; resumes 6s after the last interaction.
// Off completely when the visitor prefers reduced motion. Fixed aspect ratio, so nothing jumps while images load.
const SVG = /\.svg(\?|$)/i;
const DELAY = 4000, RESUME = 6000;

export default function KitGallery({ images, alt }) {
  const n = images.length;
  const [i, setI] = useState(0), [hover, setHover] = useState(false), [paused, setPaused] = useState(false), [hidden, setHidden] = useState(false), [reduced, setReduced] = useState(false);
  const resume = useRef(), sx = useRef(null), box = useRef(), [inView, setInView] = useState(false);
  const go = (k) => setI(((k % n) + n) % n);
  const touch = () => { setPaused(true); clearTimeout(resume.current); resume.current = setTimeout(() => setPaused(false), RESUME); };
  useEffect(() => {
    const m = matchMedia("(prefers-reduced-motion: reduce)"); setReduced(m.matches);
    const v = () => setHidden(document.hidden); v(); document.addEventListener("visibilitychange", v);
    return () => { document.removeEventListener("visibilitychange", v); clearTimeout(resume.current); };
  }, []);
  useEffect(() => {
    const el = box.current; if (!el || !("IntersectionObserver" in window)) { setInView(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setInView(true); } else { setInView(false); } }, { threshold: 0.6 });
    io.observe(el); return () => io.disconnect();
  }, []);
  const running = n > 1 && !reduced && !paused && !hover && !hidden && inView;
  useEffect(() => { if (!running) return; const t = setTimeout(() => setI((v) => (v + 1) % n), DELAY); return () => clearTimeout(t); }, [i, running, n]);

  const onKey = (e) => { if (e.key === "ArrowRight") { e.preventDefault(); touch(); go(i + 1); } if (e.key === "ArrowLeft") { e.preventDefault(); touch(); go(i - 1); } };
  const down = (e) => { sx.current = e.clientX; touch(); };
  const up = (e) => { if (sx.current == null) return; const d = e.clientX - sx.current; sx.current = null; if (Math.abs(d) > 40) go(i + (d < 0 ? 1 : -1)); };

  return (
    <div className="sk-gal" ref={box} role="region" aria-roledescription="carousel" aria-label={`${alt} photos`} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      <div className="sk-gal-main" tabIndex={0} onKeyDown={onKey} onPointerDown={down} onPointerUp={up} onPointerCancel={() => (sx.current = null)}>
        {images.map((src, k) => (
          <div key={src + k} className={"sk-slide" + (k === i ? " on" : "")} role="group" aria-roledescription="slide" aria-label={`${k + 1} of ${n}`} aria-hidden={k !== i}>
            <img src={SVG.test(src) ? src : opt(src, 828)} srcSet={SVG.test(src) ? undefined : srcSet(src, [640, 828, 1080, 1200])} sizes="(max-width:900px) 100vw, 560px"
              alt={`${alt}, view ${k + 1}`} width="800" height="800" style={imgStyle(src)} draggable="false" loading={k === 0 ? "eager" : "lazy"} fetchPriority={k === 0 ? "high" : undefined} decoding="async" />
          </div>
        ))}
        {n > 1 && <>
          <button type="button" className="sk-arr l" aria-label="Previous photo" onClick={() => { touch(); go(i - 1); }}><svg viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6" /></svg></button>
          <button type="button" className="sk-arr r" aria-label="Next photo" onClick={() => { touch(); go(i + 1); }}><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" /></svg></button>
          <div className="sk-bar" aria-hidden="true"><i key={i + (running ? "r" : "p")} style={running ? { animation: `skbar ${DELAY}ms linear forwards` } : { width: 0 }} /></div>
        </>}
      </div>
      {n > 1 && <div className="sk-dots" role="tablist" aria-label="Choose photo">
        {images.map((_, k) => <button key={k} type="button" role="tab" aria-selected={k === i} aria-label={`Photo ${k + 1}`} className={k === i ? "on" : ""} onClick={() => { touch(); go(k); }} />)}
      </div>}
      {n > 1 && <div className="sk-thumbs">
        {images.map((src, k) => (
          <button key={k} type="button" aria-label={`Show photo ${k + 1}`} aria-current={k === i} className={k === i ? "on" : ""} onClick={() => { touch(); go(k); }}>
            <img src={SVG.test(src) ? src : opt(src, 128)} alt="" width="64" height="64" style={imgStyle(src)} loading="lazy" decoding="async" draggable="false" />
          </button>
        ))}
      </div>}
    </div>
  );
}
