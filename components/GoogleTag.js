"use client";
import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

// Loads Google tag (GA4 + Google Ads) once, with no automatic page_view; a page_view is sent on every route change.
// Not loaded for staff (om_staff marker), automated browsers, or when the cookie-consent flag says no (om_consent = "no").
export default function GoogleTag({ ga4, ads, label }) {
  const path = usePathname(), [on, setOn] = useState(false), first = useRef(true);
  const g = /^G-[A-Z0-9]{4,}$/i.test(ga4 || "") ? ga4 : "", a = /^AW-\d{5,}$/i.test(ads || "") ? ads : "";
  useEffect(() => {
    try {
      if (navigator.webdriver || localStorage.getItem("om_staff") === "1" || localStorage.getItem("om_consent") === "no") return;
      if (!g && !a) return;
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag("js", new Date());
      if (g) window.gtag("config", g, { send_page_view: false });
      if (a) window.gtag("config", a);
      if (a && label) window.__omGadsTo = `${a}/${label}`;
      setOn(true);
    } catch {}
  }, [g, a, label]);
  useEffect(() => {
    if (!on) return;
    if (first.current) first.current = false;
    try { window.gtag?.("event", "page_view", { page_path: path, page_location: location.href, page_title: document.title }); } catch {}
  }, [on, path]);
  if (!on) return null;
  return <Script id="gtag-js" src={`https://www.googletagmanager.com/gtag/js?id=${g || a}`} strategy="afterInteractive" />;
}
