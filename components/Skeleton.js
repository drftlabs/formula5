// Grey shapes with a soft shimmer, shown while a page loads (instead of an empty screen).
export const Sk = ({ w, h = 16, r = 10, className = "", style }) => <i className={"sk " + className} style={{ width: w, height: h, borderRadius: r, ...style }} />;
export function GridSkeleton({ n = 8 }) {
  return <div className="om-grid sk-grid" aria-hidden="true">{Array.from({ length: n }, (_, k) => <div key={k} className="sk-card"><Sk h="auto" className="sq" r={22} /><Sk w="70%" h={20} /><Sk w="45%" h={14} /><Sk w="35%" h={18} /></div>)}</div>;
}
export function PageSkeleton({ banner = false, grid = true }) {
  return <div className="om-wrap sk-page" role="status" aria-live="polite"><span className="sr">Loading</span>{banner && <Sk h={180} r={22} className="sk-ban" />}<Sk w="52%" h={34} style={{ margin: "20px 0 18px" }} />{grid && <GridSkeleton />}</div>;
}
export function ProductSkeleton() {
  return <div className="om-wrap sk-pdp" role="status" aria-live="polite"><span className="sr">Loading</span><Sk className="sq" h="auto" r={28} /><div><Sk w="40%" h={16} /><Sk w="80%" h={44} style={{ margin: "16px 0 12px" }} /><Sk w="60%" h={18} /><Sk w="35%" h={54} style={{ margin: "22px 0" }} /><Sk h={74} r={20} /><Sk h={54} r={999} style={{ marginTop: 18 }} /></div></div>;
}
