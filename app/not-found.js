import Link from "next/link";
import Eyes from "@/components/Eyes";
export const metadata = { title: "Not found" };
export default function NotFound() {
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", textAlign: "center", padding: 24, background: "#FFF9F1", color: "#16130F" }}>
      <div><Eyes mood="look" width={150} />
        <h1 style={{ fontFamily: "var(--serif)", fontSize: "clamp(36px,8vw,64px)", margin: "16px 0 8px" }}>We looked everywhere.</h1>
        <p style={{ margin: "0 0 20px" }}>That page is not here.</p>
        <Link className="btn" href="/">Back to OOMPH</Link></div>
    </main>
  );
}
