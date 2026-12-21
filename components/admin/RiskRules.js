"use client";
import { useState, useTransition } from "react";
import { saveRiskRules, testRiskRules } from "@/lib/actions/risk";
import { RULE_LABELS } from "@/lib/risk";

const LIMITS = { duplicate: [["hours", "Within hours"]], high_value: [["limit", "Order value at or above (₹)"]], repeat_rto: [["min", "Earlier refused / returned COD orders"]], new_high: [["limit", "Order value at or above (₹)"]], bad_pin: [["min_orders", "At least this many COD orders"], ["rate", "and this % bad outcomes"]] };

export default function RiskRules({ initial }) {
  const [r, setR] = useState(initial), [msg, setMsg] = useState(null), [pending, start] = useTransition();
  const [t, setT] = useState({ total: 6000, plan: "full", sameLive: 0, rto: 0, priorOrders: 1, pinOrders: 0, pinBad: 0 }), [res, setRes] = useState(null);
  const up = (k, f, v) => setR((x) => ({ ...x, [k]: { ...x[k], [f]: v } }));
  return (
    <div>
      <div className="panel">
        <label className="chk"><input type="checkbox" checked={r.on} onChange={(e) => setR({ ...r, on: e.target.checked })} />COD risk rules are on</label>
        <div className="af" style={{ marginTop: 12 }}>
          <div className="field"><label>Token amount (₹)</label><input className="in" type="number" min="1" value={r.token_amount} onChange={(e) => setR({ ...r, token_amount: e.target.value })} /><p className="mut" style={{ fontSize: 12 }}>Asked online on "pay everything on delivery" when a rule says so. It is deducted from the total.</p></div>
        </div>
      </div>
      {Object.keys(RULE_LABELS).map((k) => (
        <div className="panel" key={k}>
          <label className="chk"><input type="checkbox" checked={!!r[k].on} onChange={(e) => up(k, "on", e.target.checked)} /><b>{RULE_LABELS[k]}</b></label>
          <div className="af" style={{ marginTop: 10 }}>
            {LIMITS[k].map(([f, l]) => <div className="field" key={f}><label>{l}</label><input className="in" type="number" min="0" value={r[k][f]} onChange={(e) => up(k, f, e.target.value)} /></div>)}
            <div className="field"><label>Action</label><select className="in" value={r[k].action} onChange={(e) => up(k, "action", e.target.value)}><option value="mark">Mark risky (call to check)</option><option value="token">Ask token (and mark)</option></select></div>
          </div>
        </div>
      ))}
      <div className="bar-actions">
        <button className="abtn" disabled={pending} onClick={() => start(async () => { const x = await saveRiskRules(r); setMsg(x.error ? { err: x.error } : { ok: "Saved." }); })}>Save rules</button>
        {msg && <span className={msg.err ? "flash err" : "flash"}>{msg.err || msg.ok}</span>}
      </div>
      <div className="panel">
        <h2 style={{ marginTop: 0 }}>Test now</h2>
        <p className="mut" style={{ marginTop: 0 }}>Try a made-up order against the rules above (unsaved changes included). Nothing is saved.</p>
        <div className="af">
          {[["total", "Order total (₹)"], ["sameLive", "Same phone: live orders recently"], ["rto", "Same phone: refused / returned COD orders"], ["priorOrders", "Same phone: earlier completed orders"], ["pinOrders", "PIN: COD orders"], ["pinBad", "PIN: bad outcomes"]].map(([k, l]) => <div className="field" key={k}><label>{l}</label><input className="in" type="number" min="0" value={t[k]} onChange={(e) => setT({ ...t, [k]: e.target.value })} /></div>)}
          <div className="field"><label>Payment plan</label><select className="in" value={t.plan} onChange={(e) => setT({ ...t, plan: e.target.value })}><option value="full">Pay everything on delivery</option><option value="p1">COD part payment 1</option><option value="p2">COD part payment 2</option><option value="online">Online</option></select></div>
        </div>
        <div className="bar-actions"><button className="abtn ghost" onClick={() => start(async () => { const x = await testRiskRules(r, { total: t.total, plan: t.plan }, t); setRes(x.error ? { err: x.error } : x.result); })}>Run test</button></div>
        {res && (res.err ? <p className="flash err">{res.err}</p> : <p className="flash">{res.flags.length ? <>Rules hit: <b>{res.flags.map((f) => RULE_LABELS[f]).join("; ")}</b>. </> : "No rule hit. "}{res.mark ? "Order is marked: call to check. " : "Not marked. "}{res.token ? `Customer pays a ₹${res.token} token.` : "No token."}</p>)}
      </div>
    </div>
  );
}
