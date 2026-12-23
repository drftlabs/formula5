"use client";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveInventory } from "@/lib/actions/admin";

export default function InventoryTable({ products, sizeKeys }) {
  const [vals, setVals] = useState(() => Object.fromEntries(products.map((p) => [p.id, { ...p.sizes }])));
  const [dirty, setDirty] = useState({}), [q, setQ] = useState(""), [only, setOnly] = useState(false), [msg, setMsg] = useState(null), [pending, start] = useTransition(), router = useRouter();
  const set = (id, s, v) => { setVals((x) => ({ ...x, [id]: { ...x[id], [s]: v } })); setDirty((d) => ({ ...d, [id]: true })); };
  const tot = (id) => Object.values(vals[id] || {}).reduce((t, n) => t + (Number(n) || 0), 0);
  const list = useMemo(() => products.filter((p) => (!q || (p.name + (p.sku || "")).toLowerCase().includes(q.toLowerCase())) && (!only || tot(p.id) <= 5 || sizeKeys.some((s) => Number(vals[p.id]?.[s] || 0) === 0)))
    // eslint-disable-next-line
    , [products, q, only, vals]);
  const n = Object.keys(dirty).length;
  const [all, setAll] = useState("50");
  // one number for every pack of every product shown (or every product, when nothing is filtered)
  const fillAll = () => {
    const v = Math.max(0, Math.round(Number(all) || 0));
    setVals((x) => { const o = { ...x }; for (const p of list) o[p.id] = Object.fromEntries(sizeKeys.map((s) => [s, v])); return o; });
    setDirty((d) => { const o = { ...d }; for (const p of list) o[p.id] = true; return o; });
    setMsg({ ok: `Set ${v} on every pack of ${list.length} product(s). Press Save to keep it.` });
  };
  const csvLine = (a) => a.map((c) => { c = String(c ?? ""); return /[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c; }).join(",");
  const download = () => {
    const rows = [csvLine(["slug", "sku", "name", ...sizeKeys.map((s) => "pack" + s)]), ...products.map((p) => csvLine([p.slug, p.sku || "", p.name, ...sizeKeys.map((s) => vals[p.id]?.[s] ?? 0)]))];
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([rows.join("\n")], { type: "text/csv" })); a.download = "oomph-inventory.csv"; a.click();
  };
  const parseCsv = (t) => { const out = []; let row = [], c = "", q = false; for (let i = 0; i < t.length; i++) { const ch = t[i]; if (q) { if (ch === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; } else if (ch === '"') q = true; else if (ch === ",") { row.push(c); c = ""; } else if (ch === "\n" || ch === "\r") { if (ch === "\r" && t[i + 1] === "\n") i++; row.push(c); c = ""; if (row.some((x) => x.trim())) out.push(row); row = []; } else c += ch; } row.push(c); if (row.some((x) => x.trim())) out.push(row); return out; };
  // CSV columns: slug or sku, then pack1 / pack2 / pack3 (any you have), or a single "stock" column that sets every pack.
  const upload = async (e) => {
    const f = e.target.files?.[0]; e.target.value = ""; if (!f) return;
    const rows = parseCsv((await f.text()).replace(/^\uFEFF/, "")); const head = (rows.shift() || []).map((h) => h.trim().toLowerCase());
    const ix = (n) => head.indexOf(n), si = ix("slug"), ki = ix("sku"), st = ix("stock");
    if (si < 0 && ki < 0) return setMsg({ err: "The CSV needs a slug or sku column." });
    const bySlug = new Map(products.map((p) => [p.slug, p])), bySku = new Map(products.filter((p) => p.sku).map((p) => [p.sku, p]));
    const nv = {}, nd = {}; let hit = 0; const miss = [];
    for (const r of rows) {
      const key = (si >= 0 ? (r[si] || "").trim() : "") || (ki >= 0 ? (r[ki] || "").trim() : ""); const p = bySlug.get(key) || bySku.get(key) || bySku.get((r[ki] || "").trim());
      if (!p) { miss.push(key); continue; }
      const cur = { ...(nv[p.id] || vals[p.id] || {}) };
      for (const s of sizeKeys) { const col = ix("pack" + s), raw = col >= 0 ? r[col] : st >= 0 ? r[st] : undefined; if (raw !== undefined && String(raw).trim() !== "" && !isNaN(Number(raw))) cur[s] = Math.max(0, Math.round(Number(raw))); }
      nv[p.id] = cur; nd[p.id] = true; hit++;
    }
    setVals((x) => ({ ...x, ...nv })); setDirty((d) => ({ ...d, ...nd }));
    setMsg({ ok: `Read ${hit} product(s) from the CSV.${miss.length ? ` Not found: ${miss.slice(0, 5).join(", ")}${miss.length > 5 ? "…" : ""}.` : ""} Press Save to keep it.` });
  };
  const unitsAll = products.reduce((t, p) => t + tot(p.id), 0);
  return (
    <>
      <div className="cards"><div className="stat"><b>{products.length}</b><span>Products</span></div><div className="stat"><b>{unitsAll}</b><span>Units in stock</span></div><div className="stat"><b>{products.filter((p) => tot(p.id) === 0).length}</b><span>Out of stock</span></div></div>
      <div className="bar-actions">
        <span className="mut" style={{ fontSize: 13 }}>Same stock for all:</span>
        <input className="in qty" type="number" min="0" value={all} onChange={(e) => setAll(e.target.value)} aria-label="Stock for every pack" />
        <button className="abtn ghost" type="button" onClick={fillAll}>Set every pack to {Math.max(0, Math.round(Number(all) || 0))}</button>
        <button className="abtn ghost" type="button" onClick={download}>Download CSV</button>
        <label className="abtn ghost" style={{ cursor: "pointer" }}>Upload CSV<input type="file" accept=".csv,text/csv" onChange={upload} hidden /></label>
      </div>
      <div className="bar-actions">
        <input className="in" style={{ width: 240 }} placeholder="Search name or SKU" value={q} onChange={(e) => setQ(e.target.value)} />
        <label className="chk" style={{ margin: 0 }}><input type="checkbox" checked={only} onChange={(e) => setOnly(e.target.checked)} />Only low / sold-out sizes</label>
        <button className="abtn" disabled={!n || pending} onClick={() => start(async () => { const r = await saveInventory(Object.keys(dirty).map((id) => ({ id, sizes: vals[id] }))); if (r.error) setMsg({ err: r.error }); else { setMsg({ ok: `Saved ${n} product(s)` }); setDirty({}); router.refresh(); } })}>{pending ? "Saving…" : n ? `Save ${n} change${n > 1 ? "s" : ""}` : "No changes"}</button>
        {msg && <span className={"flash" + (msg.err ? " err" : "")} style={{ margin: 0 }}>{msg.err || msg.ok}</span>}
      </div>
      <div className="tblwrap"><table className="tbl inv"><thead><tr><th>Product</th>{sizeKeys.map((s) => <th key={s}>Pack {s}</th>)}<th>Total</th></tr></thead><tbody>
        {list.map((p) => <tr key={p.id} className={dirty[p.id] ? "dirty" : ""}><td><Link href={`/admin/products/${p.id}`}><b>{p.name}</b></Link><br /><span className="mut">{p.sku || ""}</span></td>
          {sizeKeys.map((s) => { const v = Number(vals[p.id]?.[s] || 0); return <td key={s}><input className={"in qty" + (v === 0 ? " zero" : v <= (p.low_stock ?? 3) ? " low" : "")} type="number" min="0" value={vals[p.id]?.[s] ?? 0} onChange={(e) => set(p.id, s, e.target.value)} aria-label={`${p.name} UK ${s}`} /></td>; })}
          <td><b>{tot(p.id)}</b></td></tr>)}
        {!list.length && <tr><td colSpan={sizeKeys.length + 2} className="mut">Nothing to show.</td></tr>}
      </tbody></table></div>
      <p className="mut" style={{ fontSize: 12, marginTop: 10 }}>Red = sold out · amber = at or below the product’s low-stock alert. Edit any number, then Save.</p>
    </>
  );
}
