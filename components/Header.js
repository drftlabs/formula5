"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { useShop } from "./ShopProvider";
import { WishLink } from "./Wish";
import { opt } from "@/lib/img";
import { inr } from "@/lib/format";
import Logo from "./Logo";

const RANGES = [["body", "Body"], ["hair", "Hair"], ["face", "Face"], ["beard", "Beard"], ["feet", "Feet"], ["shave", "Shave"]];

export default function Header({ categories = [] }) {
  const { count, setDrawer, pulse } = useShop();
  const [mounted, setMounted] = useState(false), [menu, setMenu] = useState(false), [search, setSearch] = useState(false), [ping, setPing] = useState(false), [small, setSmall] = useState(false), [wide, setWide] = useState(true);
  const router = useRouter();
  const [qv, setQv] = useState(""), [sug, setSug] = useState([]);
  useEffect(() => { const q = qv.trim(); if (q.length < 2) { setSug([]); return; } const t = setTimeout(() => fetch("/api/pick?q=" + encodeURIComponent(q)).then((r) => r.json()).then((d) => setSug(d.items || [])).catch(() => {}), 220); return () => clearTimeout(t); }, [qv]);
  useEffect(() => { if (!search) { setQv(""); setSug([]); } }, [search]);
  useEffect(() => setMounted(true), []);
  useEffect(() => { if (!pulse) return; setPing(true); const t = setTimeout(() => setPing(false), 600); return () => clearTimeout(t); }, [pulse]);
  useEffect(() => {
    const s = () => setSmall(scrollY > 40), w = () => setWide(innerWidth >= 900);
    s(); w(); addEventListener("scroll", s, { passive: true }); addEventListener("resize", w);
    return () => { removeEventListener("scroll", s); removeEventListener("resize", w); };
  }, []);
  useEffect(() => { document.body.style.overflow = menu ? "hidden" : ""; const esc = (e) => e.key === "Escape" && setMenu(false); addEventListener("keydown", esc); return () => removeEventListener("keydown", esc); }, [menu]);
  const full = wide ? 83 : 59;
  return (
    <div className={"om-top" + (small ? " small" : "")}>
      <header className="om-bar">
        <div className="om-bl">
          <button className="om-ib om-burger" aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} aria-controls="ommenu" onClick={() => setMenu(!menu)}>
            {menu ? <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" /></svg> : <svg viewBox="0 0 24 24"><path d="M4 8h16M4 16h16" /></svg>}
          </button>
          <nav className="om-nav" aria-label="Primary">
            <Link href="/collections/all">Shop</Link><Link href="/kits-and-combos">Kits and combos</Link>{RANGES.map(([s, n]) => <Link key={s} href={`/categories/${s}`}>{n}</Link>)}
          </nav>
        </div>
        <Link className="om-logo" href="/" aria-label="OOMPH, home"><Logo width={small ? (wide ? 58 : 47) : full} compact={small} follow={wide} alive /></Link>
        <div className="om-tools">
          <button className="om-ib" aria-label="Search" aria-expanded={search} onClick={() => setSearch(!search)}><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></svg></button>
          <WishLink />
          <Link className="om-ib om-acct" href="/account" aria-label="Account: log in or sign up"><svg viewBox="0 0 24 24"><circle cx="12" cy="8.5" r="3.8" /><path d="M4.5 20c.9-4 3.8-6 7.5-6s6.6 2 7.5 6" /></svg></Link>
          <button className={"om-ib om-bag" + (ping ? " ping" : "")} data-bag aria-label={`Open bag, ${count} item${count === 1 ? "" : "s"}`} onClick={() => setDrawer(true)}>
            <svg viewBox="0 0 24 24"><path d="M5.5 8h13l.9 12H4.6L5.5 8Z" /><path d="M9 10V7a3 3 0 0 1 6 0v3" /></svg><span className={"om-count" + (count ? "" : " zero")}>{count}</span>
          </button>
        </div>
      </header>
      <form className={"om-search" + (search ? " open" : "")} role="search" onSubmit={(e) => { e.preventDefault(); const q = new FormData(e.target).get("q"); if (q) { setSearch(false); router.push("/search?q=" + encodeURIComponent(q)); } }}>
        <label className="sr" htmlFor="q">Search products</label>
        {search && <input id="q" name="q" type="search" placeholder="What is bugging you?" autoComplete="off" autoFocus value={qv} onChange={(e) => setQv(e.target.value)} />}
        {search && sug.length > 0 && <ul className="om-sug">{sug.map((s) => <li key={s.slug}><Link href={`/products/${s.slug}`} onClick={() => setSearch(false)}>{s.images?.[0] && <img src={opt(s.images[0], 96)} alt="" width="44" height="44" />}<span><b>{s.name}</b><small>{inr(s.price)}</small></span></Link></li>)}</ul>}
      </form>
      {mounted && createPortal(
        <div id="ommenu" className={"om-menu" + (menu ? " open" : "")} onClick={() => setMenu(false)} inert={menu ? undefined : ""}>
        <button className="om-menu-x" aria-label="Close menu" onClick={() => setMenu(false)}><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" /></svg></button>
        <div className="big">
          <Link href="/collections/all">Shop all</Link>
          <Link href="/kits-and-combos">Kits and combos</Link>
          {categories.map((c) => <Link key={c.id} href={`/categories/${c.slug}`} data-range={c.slug}><i />{c.name}</Link>)}
        </div>
        <div className="small"><Link href="/our-story">Our story</Link><Link href="/track">Where is my stuff?</Link><Link href="/account">Account</Link><Link href="/contact">Contact</Link></div>
      </div>,
        document.body)}
    </div>
  );
}
