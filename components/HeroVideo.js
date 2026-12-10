// Hero video slot for /shave-kit. URL comes from Admin → Settings (hero_video). Blank = nothing (placeholder only in dev).
export default function HeroVideo({ url, placeholder }) {
  const u = (url || "").trim();
  if (!u) return placeholder ? <div className="sk-hvid ph">Hero video goes here<br />(Admin → Settings → hero video URL)</div> : null;
  const yt = u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/);
  if (yt) return <div className="sk-hvid"><iframe src={`https://www.youtube-nocookie.com/embed/${yt[1]}?rel=0&modestbranding=1`} title="Formula5 shave kit video" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen /></div>;
  return <div className="sk-hvid"><video src={u} autoPlay muted loop playsInline controls preload="metadata" aria-label="Formula5 shave kit video" /></div>;
}
