"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

// Home banner slider. Pictures carry no text: headings and buttons are HTML on top so they stay sharp and readable.
const SLIDES = [
  { id: "everything", h: "The bits you forgot, sorted.", p: "Skin and hair care for body, hair, face, beard and feet. One job per product.", alt: "Six OOMPH products on an orange set", bg: "#FB5A27",
    cta: [["Shop by category", "/#ranges", false], ["Find my fix", "/find-my-fix", true]] },
  { id: "hair", h: "Hair that behaves.", p: "For curls, buns, colour and Sunday champi.", alt: "OOMPH hair range on a lilac set", bg: "#C694F9",
    cta: [["Shop hair", "/categories/hair", false]] },
  { id: "pack-of-3", h: "Three is cheaper.", p: "Pick a pack of 3 and save 15%.", alt: "Three tubs of OOMPH Back Facial stacked on a peach set", bg: "#F9A37E",
    cta: [["Get the pack of 3", "/products/back-facial?pack=3", false]] },
];

export default function HeroSlider() {
  const box = useRef(), [i, setI] = useState(0), hold = useRef(false);
  const go = (n) => { const el = box.current; if (!el) return; const k = (n + SLIDES.length) % SLIDES.length; el.scrollTo({ left: k * el.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };
  useEffect(() => {
    const el = box.current; if (!el) return;
    const on = () => setI(Math.round(el.scrollLeft / (el.clientWidth || 1)));
    el.addEventListener("scroll", on, { passive: true });
    return () => el.removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    const el = box.current?.parentElement; if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let f = 0; const on = () => { cancelAnimationFrame(f); f = requestAnimationFrame(() => el.style.setProperty("--hy", Math.min(70, Math.max(0, scrollY) * 0.1).toFixed(1))); };
    addEventListener("scroll", on, { passive: true }); return () => { removeEventListener("scroll", on); cancelAnimationFrame(f); };
  }, []);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => { if (!hold.current && document.visibilityState === "visible") go(i + 1); }, 6500);
    return () => clearInterval(t);
  }, [i]); // eslint-disable-line
  return (
    <section className="om-bn" style={{ background: SLIDES[i].bg }} aria-roledescription="carousel" aria-label="OOMPH highlights" onMouseEnter={() => (hold.current = true)} onMouseLeave={() => (hold.current = false)} onTouchStart={() => (hold.current = true)} onFocus={() => (hold.current = true)} onBlur={() => (hold.current = false)}>
      <div className="om-bn-track" ref={box}>
        {SLIDES.map((s, n) => (
          <div className="om-bn-s" key={s.id} role="group" aria-roledescription="slide" aria-label={`${n + 1} of ${SLIDES.length}`} data-i={n} style={{ background: s.bg }} inert={n === i ? undefined : ""}>
            <picture>
              <source media="(min-width:760px)" srcSet={`/banners/${s.id}-desktop.jpg`} />
              <img src={`/banners/${s.id}-phone.jpg`} alt={s.alt} width="900" height="1125" loading={n === 0 ? "eager" : "lazy"} fetchPriority={n === 0 ? "high" : "auto"} decoding="async" />
            </picture>
            <div className="om-wrap om-bn-copy">
              <div>
                {n === 0 ? <h1 className="om-bn-h">{s.h}</h1> : <h2 className="om-bn-h">{s.h}</h2>}
                <p>{s.p}</p>
                <div className="om-hero-cta">{s.cta.map(([t, href, alt]) => <Link key={t} className={"btn" + (alt ? " alt" : "")} href={href}>{t}</Link>)}</div>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="om-bn-dots" role="tablist" aria-label="Choose a banner">
        {SLIDES.map((s, n) => <button key={s.id} role="tab" aria-selected={n === i} aria-label={`Banner ${n + 1}`} className={n === i ? "on" : ""} onClick={() => go(n)} />)}
      </div>
    </section>
  );
}
