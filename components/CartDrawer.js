"use client";
import Eyes from "./Eyes";
import { opt } from "@/lib/img";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { useShop } from "./ShopProvider";
import { inr, packName } from "@/lib/format";
import BagSuggest from "./BagSuggest";
import { Arrow } from "./Media";

export default function CartDrawer() {
  const { items, count, subtotal, comboOff, shipping, setQty, remove, drawer, setDrawer } = useShop();
  const closeRef = useRef();
  useEffect(() => {
    document.body.style.overflow = drawer ? "hidden" : "";
    if (drawer) closeRef.current?.focus();
    const esc = (e) => e.key === "Escape" && setDrawer(false);
    addEventListener("keydown", esc); return () => removeEventListener("keydown", esc);
  }, [drawer, setDrawer]);
  const toFree = Math.max(0, shipping.min - subtotal);
  return (
    <div className={"drawer" + (drawer ? " open" : "")} inert={drawer ? undefined : ""}>
      <div className="scrim" onClick={() => setDrawer(false)} />
      <aside className="panel" role="dialog" aria-modal="true" aria-labelledby="drawerT">
        <div className="d-head"><h2 id="drawerT">Your bag <span>({count})</span></h2><button ref={closeRef} className="ib" aria-label="Close bag" onClick={() => setDrawer(false)}><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5 5 19" /></svg></button></div>
        <div className="d-body">
          {!count ? (
            <div className="ebag"><Eyes mood="down" width={100} /><b>Your bag is looking at you. It is empty.</b><Link className="btn" href="/find-my-fix" onClick={() => setDrawer(false)}>Find my fix</Link></div>
          ) : (
            <>
              <div className="om-fsb" role="status">
                <p>{toFree > 0 ? <>Add <b>{inr(toFree)}</b> more for free shipping</> : <b>You get free shipping</b>}</p>
                <i aria-hidden="true"><u style={{ width: Math.min(100, shipping.min > 0 ? (subtotal / shipping.min) * 100 : 100) + "%" }} /></i>
              </div>
              {items.some((i) => String(i.size) === "1") && <p className="om-nudge">Make it a pack of 3 and save 15%.</p>}
              {items.map((i) => (
                <div className="li" key={i.id + i.size + (i.color || "")}>
                  <div className="thumb">{i.image && <img src={opt(i.image, 128)} alt={i.name} loading="lazy" decoding="async" />}</div>
                  <div><h3><Link href={`/products/${i.slug}`} onClick={() => setDrawer(false)}>{i.name}</Link></h3><small>{i.bundle ? (i.bundle === "kit" ? "Kit" : "Combo") : /^\d+$/.test(i.size) ? packName(i.size) : i.size}{i.colorName ? ` · ${i.colorName}` : ""}</small>
                    <div className="qty"><button aria-label="Decrease quantity" onClick={() => setQty(i.id, i.size, i.qty - 1, i.color)}>−</button><span aria-live="polite">{i.qty}</span><button aria-label="Increase quantity" onClick={() => setQty(i.id, i.size, Math.min(10, i.qty + 1), i.color)}>+</button></div></div>
                  <div><div className="pr">{inr(i.price * i.qty)}</div><button className="rm" onClick={() => remove(i.id, i.size, i.color)} aria-label={`Remove ${i.name}`}>Remove</button></div>
                </div>
              ))}
              <BagSuggest slugs={items.map((i) => i.slug)} />
            </>
          )}
        </div>
        {count > 0 && <div className="d-foot">{comboOff > 0 && <div className="sub" style={{ color: "#2F8A4E" }}><span>Combo saving</span><span>−{inr(comboOff)}</span></div>}<div className="sub"><span>Subtotal</span><span>{inr(subtotal - comboOff)}</span></div><small>Shipping and taxes are shown at checkout. Secure payments.</small><Link className="btn" href="/checkout" onClick={() => setDrawer(false)}>Checkout <Arrow /></Link></div>}
      </aside>
    </div>
  );
}
