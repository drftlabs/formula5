import Link from "next/link";
import Eyes from "@/components/Eyes";
export const metadata = { title: "Not found" };
export default function NotFound() {
  return <div className="om-state"><Eyes mood="look" width={150} /><h1>We looked everywhere.</h1><Link className="btn" href="/collections/all">Back to the shop</Link></div>;
}
