"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Eyes from "./Eyes";
import { HUMAN } from "@/lib/support";

const START = ["Track my order", "Delivery time", "Cash on delivery", "Refunds"];
const SEND = {
  "Track my order": "Track my order", "Delivery time": "How long does delivery take?", "Cash on delivery": "Tell me about cash on delivery", "Refunds": "Tell me about refunds",
  "Cancel an order": "How do I cancel an order?", "Pack prices": "How do the pack sizes and prices work?", "How to use it": "How do I use it?", "Price": "What is the price?", "Track my latest orders": "Track my order",
};

// Support chat for the Contact page only. Rule-based: answers come from your Admin settings and products.
export default function SupportChat() {
  const [log, setLog] = useState([{ from: "bot", text: "Hi. What is bugging you? I can track an order, explain delivery, payment and refunds, or tell you about a product.", chips: START }]);
  const [text, setText] = useState(""), [busy, setBusy] = useState(false), [form, setForm] = useState(false), [me, setMe] = useState(null);
  const end = useRef();
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [log, busy, form]);
  useEffect(() => { fetch("/api/support/me").then((r) => r.json()).then((d) => d.signedIn && setMe(d)).catch(() => {}); }, []);

  async function send(raw) {
    const t = String(raw ?? text).trim(); if (!t || busy) return;
    if (t === HUMAN) { setForm(true); return; }
    setText(""); setBusy(true); setLog((l) => [...l, { from: "you", text: t }]);
    try {
      const r = await fetch("/api/support/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: SEND[t] || t }) });
      const d = await r.json();
      setLog((l) => [...l, { from: "bot", text: d.text, chips: d.chips || [], links: d.links || [] }]);
      if (d.human && !d.chips?.length) setForm(true);
    } catch { setLog((l) => [...l, { from: "bot", text: "Network problem. Please try again.", chips: [HUMAN] }]); }
    setBusy(false);
  }
  const last = log[log.length - 1];
  return (
    <div className="sc" role="region" aria-label="Support chat">
      <div className="sc-head"><Eyes width={44} mood="idle" /><div><b>Oomph helper</b><small>Instant answers. A person if you need one.</small></div></div>
      <div className="sc-body" aria-live="polite">
        {log.map((m, i) => (
          <div key={i} className={"sc-m " + (m.from === "you" ? "u" : "a")}>
            <p>{m.text}</p>
            {m.links?.map((l) => <Link key={l.href} className="sc-link" href={l.href}>{l.label}</Link>)}
          </div>
        ))}
        {busy && <div className="sc-m a typing" aria-label="Typing"><span /><span /><span /></div>}
        {form && <TeamForm me={me} log={log} onDone={(ref) => { setForm(false); setLog((l) => [...l, { from: "bot", text: `Sent. Your reference is ${ref}. We will reply by email.`, chips: [] }]); }} onClose={() => setForm(false)} />}
        <div ref={end} />
      </div>
      {!busy && !form && last?.from === "bot" && last.chips?.length > 0 && <div className="sc-chips">{last.chips.map((c) => <button key={c} type="button" onClick={() => send(c)}>{c}</button>)}</div>}
      <form className="sc-in" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={300} placeholder="Type your question" aria-label="Type your question" />
        <button type="submit" disabled={busy || !text.trim()}>Send</button>
      </form>
    </div>
  );
}

function TeamForm({ me, log, onDone, onClose }) {
  const [v, setV] = useState({ name: me?.name || "", email: me?.email || "", phone: me?.phone || "", order: "", question: "", website: "" }), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => { if (me) setV((x) => ({ ...x, name: x.name || me.name || "", email: me.email || x.email, phone: x.phone || me.phone || "" })); }, [me]);
  const set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.value }));
  async function go(e) {
    e.preventDefault(); setErr(""); setBusy(true);
    try {
      const r = await fetch("/api/support/request", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...v, history: log.map((m) => ({ from: m.from, text: m.text })).slice(-8) }) });
      const d = await r.json(); if (!r.ok) throw new Error(d.error || "Could not send. Please try again.");
      onDone(d.ref);
    } catch (x) { setErr(x.message); setBusy(false); }
  }
  return (
    <form className="sc-form form" onSubmit={go}>
      <b>Send to the team</b>
      <div className="field"><label htmlFor="sc-n">Name</label><input id="sc-n" required autoComplete="name" value={v.name} onChange={set("name")} maxLength={120} /></div>
      <div className="field"><label htmlFor="sc-e">Email</label><input id="sc-e" type="email" required autoComplete="email" value={v.email} onChange={set("email")} readOnly={!!me} maxLength={200} /></div>
      <div className="field"><label htmlFor="sc-p">Mobile</label><input id="sc-p" type="tel" required inputMode="tel" autoComplete="tel" value={v.phone} onChange={set("phone")} maxLength={20} /></div>
      <div className="field"><label htmlFor="sc-o">Order number (optional)</label><input id="sc-o" placeholder="OM-1001" value={v.order} onChange={set("order")} maxLength={20} /></div>
      <div className="field"><label htmlFor="sc-q">Your question</label><textarea id="sc-q" required rows={3} value={v.question} onChange={set("question")} maxLength={2000} /></div>
      <input type="text" name="website" value={v.website} onChange={set("website")} tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: "-9999px", width: 1, height: 1, opacity: 0 }} />
      {err && <p className="msg-err" role="alert">{err}</p>}
      <div className="sc-acts"><button className="btn" type="submit" disabled={busy}>{busy ? "Sending…" : "Send"}</button><button className="btn alt" type="button" onClick={onClose}>Cancel</button></div>
    </form>
  );
}
