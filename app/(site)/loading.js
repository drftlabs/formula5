import Eyes from "@/components/Eyes";
export default function Loading() {
  return <div className="om-state" role="status" aria-live="polite"><Eyes mood="blink" width={120} /><span className="sr">Loading</span></div>;
}
