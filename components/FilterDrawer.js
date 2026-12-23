"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

// "Filter" button that opens a drop-down panel with Category and Concern chips. Picking one goes to that page and closes the panel.
export default function FilterDrawer({ groups = [], count = 0 }) {
  const [open, setOpen] = useState(false);
  useEffect(() => { const k = (e) => e.key === "Escape" && setOpen(false); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, []);
  return (
    <div className={"om-fd" + (open ? " open" : "")}>
      <button type="button" className="om-fd-btn" aria-expanded={open} onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M7 12h10M10 17h4" /></svg>Filter{count > 0 && <i>{count}</i>}<svg className="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </button>
      <div className="om-fd-panel" hidden={!open}>
        {groups.map((g) => (
          <div className="om-fd-g" key={g.title}>
            <h3>{g.title}</h3>
            <div>{g.items.map((it) => <Link key={it.label} href={it.href} scroll={false} className={"om-chip2" + (it.on ? " on" : "")} onClick={() => setOpen(false)}>{it.label}</Link>)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
