import { Baloo_2, DM_Sans } from "next/font/google";
import "./globals.css";
import "./pages.css";
import "./legacy.css";
import "./oomph.css";
import { SITE_URL } from "@/lib/format";

const baloo = Baloo_2({ subsets: ["latin"], weight: ["800"], variable: "--font-baloo", display: "swap" });
const dm = DM_Sans({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--font-dm", display: "swap" });

const DESC = "OOMPH is skin and hair care for the bits everyone has and nobody talks about. Backs, thighs, pits, heels, beards. One job per product.";
export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "OOMPH | Skin with a bit of oomph", template: "%s | OOMPH" },
  description: DESC,
  alternates: { canonical: "/" },
  applicationName: "OOMPH",
  icons: { icon: [{ url: "/brand/favicon.svg", type: "image/svg+xml" }, { url: "/icon.png", type: "image/png" }], apple: "/apple-icon.png" },
  openGraph: { siteName: "OOMPH", type: "website", locale: "en_IN", url: SITE_URL, title: "OOMPH | Skin with a bit of oomph", description: DESC, images: [{ url: "/brand/share-1200x630.png", width: 1200, height: 630, alt: "OOMPH" }] },
  twitter: { card: "summary_large_image", images: ["/brand/share-1200x630.png"] },
};
export const viewport = { themeColor: "#FFF9F1", colorScheme: "light", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${baloo.variable} ${dm.variable}`}>
      <body style={{ background: "#FFF9F1", color: "#16130F" }}>{children}</body>
    </html>
  );
}
