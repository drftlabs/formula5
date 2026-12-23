"use client";
import { useRef, useState, useEffect, useCallback } from "react";
import { isVideo, opt } from "@/lib/img";

// Product image slider. Auto-advances until someone touches it. Pinch-to-zoom works on the image only (page zoom is off).
// A zoom button opens a full-screen viewer. Built for JPEGs that carry their own background; placeholders stand in until photos exist.
// A video slide plays by itself, muted and looping, with no controls. It only runs while it is the visible slide.
function Clip({ src, active }) {
  const v = useRef();
  useEffect(() => { const el = v.current; if (!el) return; if (active) { el.muted = true; const p = el.play(); p && p.catch(() => {}); } else el.pause(); }, [active]);
  return <video ref={v} src={src} muted loop autoPlay playsInline preload="auto" disablePictureInPicture disableRemotePlayback controlsList="nodownload nofullscreen noremoteplayback" tabIndex={-1} aria-hidden="true" onContextMenu={(e) => e.preventDefault()} style={{ objectFit: "cover", objectPosition: "center", width: "100%", height: "100%" }} />;
}
const Slide = ({ s, product, k, big, active, alt, pills }) => (
  <>
    {s.src && isVideo(s.src) ? <Clip src={s.src} active={active} />
      : s.src ? <img onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} src={s.src} alt={alt || `${product.name}, view ${k + 1}`} loading={k && !big ? "lazy" : "eager"} decoding="async" draggable="false" />
      : <div className="pg-ph"><b>{product.name}</b></div>}
    {k === 1 && pills.length > 0 && <ul className="pg-pills">{pills.slice(0, 3).map((t) => <li key={t}>{t}</li>)}</ul>}
  </>
);

export default function PdpGallery({ images = [], product, alts = [], pills = [] }) {
  const ref = useRef(), z = useRef({ s: 1, x: 0, y: 0, d0: 0, s0: 1, px: 0, py: 0 }), last = useRef(0);
  const touch = () => { last.current = Date.now(); };
  const hold = useRef({ t: 0, x: 0, y: 0, el: null });
  const holdEnd = () => { const h = hold.current; clearTimeout(h.t); if (h.el) { h.el.classList.remove("holdzoom"); h.el = null; setZoomed(false); } };
  const holdStart = (e) => {
    touch(); const h = hold.current; holdEnd(); h.x = e.clientX; h.y = e.clientY;
    const slide = e.target.closest?.(".pg-slide"), img = slide?.querySelector("img"); if (!img || z.current.s > 1) return;
    h.t = setTimeout(() => { const r = img.getBoundingClientRect(); img.style.transformOrigin = `${((h.x - r.left) / r.width) * 100}% ${((h.y - r.top) / r.height) * 100}%`; img.classList.add("holdzoom"); h.el = img; setZoomed(true); }, 380);
  };
  const holdMove = (e) => { const h = hold.current; if (Math.hypot(e.clientX - h.x, e.clientY - h.y) > 10) { if (!h.el) clearTimeout(h.t); } if (h.el) { const r = h.el.getBoundingClientRect(); h.el.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`; } };
  const [i, setI] = useState(0), [zoomed, setZoomed] = useState(false), [box, setBox] = useState(false), [hover, setHover] = useState(false);
  const slides = images.length ? images.map((src) => ({ src: isVideo(src) ? src : opt(src, 1080), raw: src })) : [{ art: "ph" }];
  const n = slides.length;
  const upd = useCallback(() => { const el = ref.current; if (el) setI(Math.round(el.scrollLeft / el.clientWidth)); }, []);
  const go = (k) => { const el = ref.current; if (el) el.scrollTo({ left: ((k % n) + n) % n * el.clientWidth, behavior: "smooth" }); };


  // Auto-advance every 3 seconds, loops from the last image back to the first. Pauses on hover, touch, zoom and full screen.
  useEffect(() => {
    if (n < 2 || typeof window === "undefined" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => {
      if (hover || zoomed || box || document.visibilityState !== "visible" || Date.now() - last.current < 5000) return;
      const el = ref.current; if (!el) return;
      const cur = Math.round(el.scrollLeft / el.clientWidth);
      el.scrollTo({ left: ((cur + 1) % n) * el.clientWidth, behavior: "smooth" });
    }, 3000);
    return () => clearInterval(t);
  }, [n, hover, zoomed, box]);

  // pinch to zoom, on the image only
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const node = () => el.children[Math.round(el.scrollLeft / el.clientWidth)]?.firstElementChild;
    const apply = (anim) => { const m = node(); if (!m) return; const { s, x, y } = z.current; m.style.transition = anim ? "transform .25s ease" : "none"; m.style.transform = `translate(${x}px,${y}px) scale(${s})`; m.style.transformOrigin = "50% 50%"; };
    const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const start = (e) => {
      touch();
      if (e.touches.length === 2) { z.current.d0 = dist(e.touches); z.current.s0 = z.current.s; setZoomed(true); }
      else if (e.touches.length === 1) { z.current.px = e.touches[0].clientX; z.current.py = e.touches[0].clientY; }
    };
    const move = (e) => {
      const c = z.current; touch();
      if (e.touches.length === 2) { e.preventDefault(); c.s = Math.min(4, Math.max(1, c.s0 * dist(e.touches) / c.d0)); apply(false); }
      else if (e.touches.length === 1 && c.s > 1) {
        e.preventDefault();
        const w = el.clientWidth * (c.s - 1) / 2, h = el.clientHeight * (c.s - 1) / 2;
        c.x = Math.max(-w, Math.min(w, c.x + e.touches[0].clientX - c.px)); c.y = Math.max(-h, Math.min(h, c.y + e.touches[0].clientY - c.py));
        c.px = e.touches[0].clientX; c.py = e.touches[0].clientY; apply(false);
      }
    };
    const end = (e) => { touch(); if (e.touches.length === 0 && z.current.s < 1.05) { z.current.s = 1; z.current.x = 0; z.current.y = 0; apply(true); setZoomed(false); } };
    el.addEventListener("touchstart", start, { passive: true }); el.addEventListener("touchmove", move, { passive: false }); el.addEventListener("touchend", end); el.addEventListener("touchcancel", end);
    return () => { el.removeEventListener("touchstart", start); el.removeEventListener("touchmove", move); el.removeEventListener("touchend", end); el.removeEventListener("touchcancel", end); };
  }, []);
  useEffect(() => { const c = z.current; if (c.s !== 1) { c.s = 1; c.x = 0; c.y = 0; ref.current && [...ref.current.children].forEach((d) => { const m = d.firstElementChild; if (m) m.style.transform = ""; }); setZoomed(false); } }, [i]);

  useEffect(() => {
    if (!box) return;
    const k = (e) => { if (e.key === "Escape") setBox(false); if (e.key === "ArrowRight") setI((v) => (v + 1) % n); if (e.key === "ArrowLeft") setI((v) => (v - 1 + n) % n); };
    document.body.style.overflow = "hidden"; addEventListener("keydown", k);
    return () => { document.body.style.overflow = ""; removeEventListener("keydown", k); };
  }, [box, n]);
  const key = (e) => { touch(); if (e.key === "ArrowRight") go(i + 1); if (e.key === "ArrowLeft") go(i - 1); };
  return (
    <div className="pg" role="region" aria-roledescription="carousel" aria-label="Product images" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      <div className="pg-main">
        <div className={"pg-track" + (zoomed ? " zoomed" : "")} ref={ref} onScroll={upd} tabIndex={0} onKeyDown={key} onPointerDown={holdStart} onPointerMove={holdMove} onPointerUp={holdEnd} onPointerCancel={holdEnd} onPointerLeave={holdEnd}>
          {slides.map((s, k) => <div className="pg-slide" key={k} role="group" aria-roledescription="slide" aria-label={`${k + 1} of ${n}`}><Slide s={s} product={product} k={k} active={k === i} alt={alts[k]} pills={pills} /></div>)}
        </div>
        <button className="pg-zoom" aria-label="Open photos full screen" onClick={() => { touch(); setBox(true); }}><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4.2-4.2M11 8v6M8 11h6" /></svg></button>
        {n > 1 && <>
          <button className="pg-arr l" aria-label="Previous image" onClick={() => { touch(); go(i - 1); }}><svg viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6" /></svg></button>
          <button className="pg-arr r" aria-label="Next image" onClick={() => { touch(); go(i + 1); }}><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" /></svg></button>
        </>}
      </div>
      {n > 1 && <div className="pg-thumbs" role="tablist" aria-label="Choose image">{slides.map((s, k) => <button key={k} role="tab" aria-selected={k === i} aria-label={`Image ${k + 1}`} className={k === i ? "on" : ""} onClick={() => { touch(); go(k); }}>{s.raw && !isVideo(s.raw) ? <img src={opt(s.raw, 160)} alt="" loading="lazy" decoding="async" /> : <span>{k + 1}</span>}</button>)}</div>}
      {n > 1 && <div className="pg-bar" role="tablist">{slides.map((s, k) => <button key={k} role="tab" aria-selected={k === i} aria-label={`Image ${k + 1}`} className={k === i ? "on" : ""} onClick={() => { touch(); go(k); }} />)}</div>}
      {box && (
        <div className="pg-lb" role="dialog" aria-modal="true" aria-label="Product photos" onClick={(e) => e.target === e.currentTarget && setBox(false)}>
          <button className="pg-x" aria-label="Close" onClick={() => setBox(false)}><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
          <div className="pg-lb-stage"><div className="pg-lb-slide"><Slide s={slides[i]} product={product} k={i} big active alt={alts[i]} pills={pills} /></div></div>
          {n > 1 && <>
            <button className="pg-arr l show" aria-label="Previous image" onClick={() => setI((i - 1 + n) % n)}><svg viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6" /></svg></button>
            <button className="pg-arr r show" aria-label="Next image" onClick={() => setI((i + 1) % n)}><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" /></svg></button>
            <div className="pg-dots lb">{slides.map((s, k) => <button key={k} aria-label={`Image ${k + 1}`} className={k === i ? "on" : ""} onClick={() => setI(k)} />)}</div>
          </>}
        </div>
      )}
    </div>
  );
}
