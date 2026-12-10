"use client";
import { useEffect, useRef, useState } from "react";
import { ITEMS, STEPS, RITUALS, KITS, imgStyle } from "@/lib/kits/shaveKit";
import { ping } from "@/lib/analytics";

// Ritual drawer: switch (Premium / Starter), step rail, vertical stepper. One step open at a time.
const reduced = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const stepImg = (s) => (s.items[0] ? ITEMS[s.items[0]].image : "/kits/items/card.svg");

export default function KitRitual({ kit, ritual, setRitual, switchKit, onAddKit, sold }) {
  const ids = RITUALS[ritual], steps = ids.map((id) => STEPS[id]);
  const [open, setOpen] = useState(-1);
  const cards = useRef([]), heads = useRef([]);
  useEffect(() => { setOpen(-1); }, [ritual]);
  const other = ritual !== kit;

  const show = (k, scroll) => {
    setOpen(k);
    if (k < 0) return;
    ping({ t: "ritual_step_view", path: location.pathname, d: `${ritual}:${k + 1}` });
    setTimeout(() => {
      heads.current[k]?.focus({ preventScroll: true });
      if (scroll) cards.current[k]?.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" });
    }, 60);
  };
  const toggle = (k) => (open === k ? setOpen(-1) : show(k, false));

  return (
    <div className="sk-rit">
      <div className="sk-seg" role="radiogroup" aria-label="Choose ritual">
        {["premium", "starter"].map((r) => (
          <button key={r} type="button" role="radio" aria-checked={ritual === r} className={ritual === r ? "on" : ""} onClick={() => setRitual(r)}>{KITS[r].fullRitualLabel}</button>
        ))}
      </div>
      {other && (
        <p className="sk-cross" role="status">
          This ritual uses the {KITS[ritual].short} kit.
          <button type="button" onClick={() => switchKit(ritual)}>Switch kit</button>
        </p>
      )}

      <div className="sk-rail" role="list" aria-label="Ritual steps">
        {steps.map((s, k) => (
          <button key={s.id} type="button" role="listitem" className={"sk-chip" + (open === k ? " on" : "") + (open > k ? " done" : "")} onClick={() => show(k, true)} aria-label={`Step ${k + 1}: ${s.short}`}>
            <img src={stepImg(s)} alt="" width="28" height="28" style={imgStyle(stepImg(s))} loading="lazy" />
            <span><b>{String(k + 1).padStart(2, "0")}</b> {s.short}</span>
            {open > k && <svg className="sk-chk" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
          </button>
        ))}
      </div>

      <ol className="sk-steps">
        {steps.map((s, k) => {
          const on = open === k, last = k === steps.length - 1;
          return (
            <li key={s.id} ref={(el) => (cards.current[k] = el)} className={"sk-step" + (on ? " on" : "") + (open > k ? " done" : "")}>
              <button type="button" className="sk-step-h" id={`sk-sh-${ritual}-${k}`} aria-expanded={on} aria-controls={`sk-sp-${ritual}-${k}`} onClick={() => toggle(k)}>
                <span className="num">{String(k + 1).padStart(2, "0")}</span>
                <img src={stepImg(s)} alt="" width="48" height="48" style={imgStyle(stepImg(s))} loading="lazy" />
                <span className="t"><b>{s.name}{s.size ? `, ${s.size}` : ""}</b><small>{s.benefit}</small></span>
                <svg className="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
              </button>
              <div className={"sk-collapse" + (on ? " open" : "")}>
                <div className="in">
                  <div id={`sk-sp-${ritual}-${k}`} role="region" aria-labelledby={`sk-sh-${ritual}-${k}`} className="sk-step-b" tabIndex={-1} ref={(el) => (heads.current[k] = el)} inert={on ? undefined : ""}>
                    <div className="sk-step-img"><img src={stepImg(s)} alt={s.name} width="400" height="400" style={imgStyle(stepImg(s))} loading="lazy" /></div>
                    <div className="sk-step-txt">
                      <p className="sk-eyebrow">{s.benefit}</p>
                      <h4>{s.name}{s.size ? <span> · {s.size}</span> : null}</h4>
                      <h5>What it does</h5>
                      <p>{s.what.join(" ")}</p>
                      <h5>How to use</h5>
                      <ol className="how">{s.how.map((h, n) => <li key={n}>{h}</li>)}</ol>
                      {s.tip && <p className="tip">Tip: {s.tip}</p>}
                      <p className="time"><span>Time</span> {s.time}</p>
                      <div className="sk-step-nav">
                        {k > 0 ? <button type="button" className="sk-alt" onClick={() => show(k - 1, true)}>← Previous step</button> : <span />}
                        {!last
                          ? <button type="button" className="sk-go" onClick={() => show(k + 1, true)}>Next step →</button>
                          : <button type="button" className="sk-go" disabled={sold} onClick={onAddKit}>{sold ? "Sold out" : "Add kit to cart"}</button>}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
