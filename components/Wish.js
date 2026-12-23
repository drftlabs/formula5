"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

// Wishlist lives in this browser only (localStorage). No account needed.
const KEY = "om_wish";
const read = () => { try { const a = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(a) ? a : []; } catch { return []; } };
export function useWish() {
  const [list, setList] = useState([]);
  useEffect(() => { const f = () => setList(read()); f(); addEventListener("om-wish", f); addEventListener("storage", f); return () => { removeEventListener("om-wish", f); removeEventListener("storage", f); }; }, []);
  const toggle = (slug) => { const cur = read(), next = cur.includes(slug) ? cur.filter((x) => x !== slug) : [slug, ...cur].slice(0, 60); try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {} dispatchEvent(new Event("om-wish")); };
  return { list, has: (s) => list.includes(s), toggle };
}
export function WishButton({ slug, name, className = "" }) {
  const { has, toggle } = useWish(), on = has(slug);
  return (
    <button type="button" className={"om-heart " + className + (on ? " on" : "")} aria-pressed={on} aria-label={on ? `Remove ${name} from wishlist` : `Save ${name} to wishlist`} onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(slug); }}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2Z" /></svg>
    </button>
  );
}
export function WishLink() {
  const { list } = useWish();
  return <Link className="om-ib om-wl" href="/wishlist" aria-label={`Wishlist, ${list.length} saved`}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2Z" /></svg>{list.length > 0 && <span className="om-count">{list.length}</span>}</Link>;
}
