import Link from "next/link";
export const metadata = { title: "Our story", description: "Most brands sell you ten face products and forget the rest of you. OOMPH starts with the parts people whisper about." };
export default function Story() {
  return (
    <div className="page"><div className="wrap" style={{ maxWidth: 820 }}>
      <div className="crumbs"><Link href="/">Home</Link><span>Our story</span></div>
      <h1 className="page-title">The bits nobody talks about.</h1>
      <div className="prose">
        <p>Most brands sell you ten face products and forget the rest of you.</p>
        <p>We started with the parts people whisper about: backs, thighs, pits, heels, beards. Everyone has them. Nobody builds for them.</p>
        <p>So each product does one job. It has a name that says what it does. The key ingredients are on the front, the full list is on the back, and how to use it is one line.</p>
        <p>That is it. No ten-step routine. No lectures.</p>
        <p><b>A note from us.</b> Somewhere along the way, skincare got serious and a little bit shy. Nobody talks about the sweaty back, the rubbing thighs or the heel that catches the bedsheet, but everybody has one. We wanted to make products for those, and to make them without the fuss. Say what it does. Show what is in it. Let you get on with your day. If something is bugging you and we do not make it yet, tell us. That is how the next product starts.</p>
      </div>
      <p style={{ marginTop: 36 }}><Link className="btn" href="/collections/all">Shop the launch 20</Link></p>
    </div></div>
  );
}
