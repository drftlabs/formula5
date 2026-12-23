"use client";
import Link from "next/link";
import { useState } from "react";
import Eyes from "./Eyes";
import { opt } from "@/lib/img";
import { inr } from "@/lib/format";

const AREAS = [["body", "Body"], ["hair", "Hair"], ["face", "Face"], ["beard", "Beard"], ["feet", "Feet"], ["shave", "Shave"]];
// Three questions: where, what is bothering you, how many. Ends on one product with the pack already chosen.
export default function FindMyFix({ problems }) {
  const [step, setStep] = useState(0), [area, setArea] = useState(""), [prob, setProb] = useState(null), [qty, setQty] = useState(1);
  const areas = AREAS.filter(([k]) => problems.some((p) => p.range === k));
  const list = problems.filter((p) => p.range === area);
  const back = () => setStep((s) => Math.max(0, s - 1));
  const reset = () => { setStep(0); setArea(""); setProb(null); setQty(1); };
  return (
    <section className="om-sec om-fmf" data-range={area || "body"} aria-live="polite">
      <div className="om-wrap">
        <div className="om-fmf-top">
          <Eyes width={72} ring="#FFF9F1" variant={step === 3 ? "happy" : ""} look={[step * 3 - 4, 4]} />
          <p className="om-eyebrow">Find my fix · {Math.min(step + 1, 3)} of 3</p>
          <i className="om-fmf-bar" aria-hidden="true"><u style={{ width: (step >= 3 ? 100 : (step / 3) * 100 + 8) + "%" }} /></i>
        </div>
        {step === 0 && <div className="om-fmf-s" key="s0"><h1 className="om-h2">Where is the <em>problem?</em></h1>
          <div className="om-fmf-opts">{areas.map(([k, l]) => <button key={k} data-range={k} onClick={() => { setArea(k); setStep(1); }}>{l}</button>)}</div></div>}
        {step === 1 && <div className="om-fmf-s" key="s1"><h1 className="om-h2">What is <em>bugging you?</em></h1>
          <div className="om-fmf-opts col">{list.map((p) => <button key={p.slug} data-range={p.range} onClick={() => { setProb(p); setStep(2); }}>{p.label}</button>)}</div></div>}
        {step === 2 && <div className="om-fmf-s" key="s2"><h1 className="om-h2">How <em>many?</em></h1>
          <div className="om-fmf-opts col">
            <button data-range={area} onClick={() => { setQty(1); setStep(3); }}>Just one to try</button>
            <button data-range={area} onClick={() => { setQty(3); setStep(3); }}>Travel combo of 3<small>Save 15%</small></button>
          </div></div>}
        {step === 3 && prob && <div className="om-fmf-s" key="s3"><h1 className="om-h2">Your <em>fix.</em></h1>
          <Link className="om-fmf-res" href={`/products/${prob.slug}?pack=${qty}`}>
            <span className="fmf-ph">{prob.image && <img src={opt(prob.image, 384)} alt="" />}</span>
            <span><b>{prob.name}</b><small>{prob.sub}</small><em>{qty === 3 ? "Travel combo of 3" : "Single"} · from {inr(prob.price1)}</em></span>
          </Link>
          <div className="om-fmf-cta"><Link className="btn" href={`/products/${prob.slug}?pack=${qty}`}>See it</Link><button className="btn alt" onClick={reset}>Start again</button></div></div>}
        {step > 0 && step < 3 && <button className="om-fmf-back" onClick={back}>Back</button>}
      </div>
    </section>
  );
}
