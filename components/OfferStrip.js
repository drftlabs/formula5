// Offers: coloured cards that glide sideways on their own, each with its own little icon animation. Press or hover to pause.
const TONES = ["#FF6A2C", "#C590F8", "#F6D04D", "#8FD3E8", "#F58FB1", "#BEDB72"];
const MOVES = ["spin", "bounce", "wiggle", "pulse", "flip", "swing"];
export default function OfferStrip({ items }) {
  if (!items?.length) return null;
  const reps = Math.max(2, Math.ceil(6 / items.length));
  const group = (h) => <ul className="om-off-g" key={h} aria-hidden={h ? "true" : undefined}>{Array.from({ length: reps }, () => items).flat().map((o, n) => { const k = n % items.length; return <li key={n} style={{ "--oc": TONES[k % TONES.length] }}><i className={"m-" + MOVES[k % MOVES.length]} aria-hidden="true">{o.i}</i><span><b>{o.t}</b><em>{o.d}</em></span></li>; })}</ul>;
  return (
    <div className="om-off" aria-label="Offers">
      <h3 className="om-sech">Offers</h3>
      <div className="om-off-mq"><div className="om-off-t">{[0, 1].map(group)}</div></div>
    </div>
  );
}
