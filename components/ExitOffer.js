"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useShop } from "./ShopProvider";

// "Before you go": shown once per visit when the mouse leaves through the top of the page (desktop),
// or after a quiet moment on a product page or bag (phones). The offer is the real prepaid discount,
// so there is no code to copy. Never shown on checkout, the order page or admin.
export default function ExitOffer({ pct, freeShip }) {
  const path = usePathname() || "/", { count, setDrawer } = useShop(), [open, setOpen] = useState(false);
  const blocked = /^\/(checkout|admin|account)/.test(path);
  useEffect(() => {
    if (blocked || !(pct > 0)) return;
    let seen = false; try { seen = sessionStorage.getItem("om_exit") === "1"; } catch {}
    if (seen) return;
    const show = () => { try { sessionStorage.setItem("om_exit", "1"); } catch {} setOpen(true); cleanup(); };
    const t0 = Date.now(); let idle;
    const out = (e) => { if (e.clientY <= 0 && Date.now() - t0 > 6000) show(); };
    const touchy = matchMedia("(hover: none)").matches;
    const arm = () => { clearTimeout(idle); if (touchy && (path.startsWith("/products/") || count > 0)) idle = setTimeout(show, 35000); };
    const cleanup = () => { document.removeEventListener("mouseout", out); removeEventListener("pointerdown", arm); removeEventListener("scroll", arm); clearTimeout(idle); };
    document.addEventListener("mouseout", out); addEventListener("pointerdown", arm, { passive: true }); addEventListener("scroll", arm, { passive: true }); arm();
    return cleanup;
  }, [path, blocked, pct, count]);
  useEffect(() => { if (!open) return; const k = (e) => e.key === "Escape" && setOpen(false); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [open]);
  if (!open) return null;
  return (
    <div className="om-xo" role="dialog" aria-modal="true" aria-labelledby="xo-t" onClick={() => setOpen(false)}>
      <div className="om-xo-p" onClick={(e) => e.stopPropagation()}>
        <button className="om-xo-x" aria-label="Close" onClick={() => setOpen(false)}><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" /></svg></button>
        <p className="om-eyebrow">Before you go</p>
        <h2 id="xo-t">{pct}% off when you <em>pay online.</em></h2>
        <p>{freeShip ? "Free shipping too. " : ""}It is applied at checkout. No code needed.</p>
        {count > 0 ? <button className="btn" onClick={() => { setOpen(false); setDrawer(true); }}>Back to my bag</button> : <Link className="btn" href="/collections/all" onClick={() => setOpen(false)}>Shop now</Link>}
        <button className="om-xo-n" onClick={() => setOpen(false)}>No thanks</button>
      </div>
    </div>
  );
}
