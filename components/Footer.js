import Link from "next/link";
import TrackOpen from "./TrackOpen";
import { POLICY_LIST } from "@/lib/legalDefaults";

// Columns come from Settings > footer_cols when set; otherwise the five ranges, company links and policies fill in automatically.
export default function Footer({ settings, categories = [] }) {
  const ig = settings.instagram;
  const cols = Array.isArray(settings.footer_cols) && settings.footer_cols.length ? settings.footer_cols : null;
  const co = [settings.legal_name, settings.address].filter(Boolean).join(", ");
  return (
    <footer className="om-foot" id="footer">
      <div className="om-foot-in">
        <div className="om-foot-top">
          <div className="om-foot-brand">
            <Link href="/" aria-label="OOMPH, back to top"><img src="/brand/oomph-stacked-orange.svg" alt="OOMPH" width="320" height="288" /></Link>
            <p>Skin with a bit of oomph.</p>
            {ig && <a className="om-ig" href={`https://instagram.com/${ig}`} target="_blank" rel="noopener" aria-label="OOMPH on Instagram"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4.2" /><circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none" /></svg><span>@{ig}</span></a>}
          </div>
          <div className="om-foot-cols">
            {cols ? cols.map((c) => <div key={c.title}><h4>{c.title}</h4>{(c.links || []).map((l) => <Link key={l.href + l.label} href={l.href}>{l.label}</Link>)}</div>) : (
              <>
                <div><h4>Shop</h4><Link href="/collections/all">Everything</Link><Link href="/kits-and-combos">Kits and combos</Link>{categories.map((c) => <Link key={c.id} href={`/categories/${c.slug}`}>{c.name}</Link>)}</div>
                <div><h4>OOMPH</h4><Link href="/our-story">Our story</Link><Link href="/contact">Contact</Link><Link href="/complaint">Raise a complaint</Link><TrackOpen className="om-tracklink">Where is my stuff?</TrackOpen></div>
                <div><h4>Policies</h4>{POLICY_LIST.filter((p) => !["returns", "exchange"].includes(p.slug)).map((p) => <Link key={p.slug} href={`/policies/${p.slug}`}>{p.title}</Link>)}</div>
              </>
            )}
          </div>
        </div>
        <ul className="om-pay" aria-label="Payment options"><li>UPI</li><li>Cards</li><li>Net banking</li><li>Wallets</li><li>Cash on delivery</li></ul>
        <div className="om-foot-bot">
          <div>© {new Date().getFullYear()} {settings.business_name || "OOMPH"}. All rights reserved.{co ? " " + co + "." : ""}{settings.gst_number ? " GST " + settings.gst_number + "." : ""}</div>
          <div>{settings.contact_email && <a href={`mailto:${settings.contact_email}`}>{settings.contact_email}</a>}{settings.contact_email && settings.contact_phone ? " · " : ""}{settings.contact_phone}{(settings.contact_email || settings.contact_phone) ? " · " : ""}UPI, cards, netbanking and cash on delivery · India · ₹</div>
        </div>
      </div>
    </footer>
  );
}
