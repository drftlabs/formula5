"use client";
import { useState } from "react";
import { addDemoReviews, deleteDemoReviews, deleteAllReviews } from "@/lib/actions/reviews";

export default function ReviewTools({ demo, total }) {
  const [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  async function run(fn, ok) { setBusy(true); setMsg(""); const r = await fn(); setBusy(false); setMsg(r?.error ? r.error : ok(r)); if (!r?.error) setTimeout(() => location.reload(), 700); }
  return (
    <div className="card" style={{ margin: "0 0 18px", padding: 16 }}>
      <b>Test tools</b>
      <p className="sub" style={{ margin: "6px 0 12px" }}>{demo} sample review{demo === 1 ? "" : "s"} and {total - demo} other review{total - demo === 1 ? "" : "s"} right now. Sample reviews are test data. Delete them before you launch.</p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button className="btn" disabled={busy} onClick={() => run(addDemoReviews, (r) => `Added ${r.count} sample reviews.`)}>Add sample reviews</button>
        <button className="btn alt" disabled={busy || !demo} onClick={() => confirm("Delete all sample reviews?") && run(deleteDemoReviews, () => "Sample reviews deleted.")}>Delete sample reviews</button>
        <button className="btn alt" disabled={busy || !total} style={{ borderColor: "#c0392b", color: "#c0392b" }} onClick={() => { const t = prompt("This deletes EVERY review, including real ones. Type DELETE to confirm."); if (t) run(() => deleteAllReviews(t), () => "All reviews deleted."); }}>Delete ALL reviews</button>
      </div>
      {msg && <p role="status" style={{ marginTop: 10 }}>{msg}</p>}
    </div>
  );
}
