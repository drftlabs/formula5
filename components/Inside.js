import Link from "next/link";
import { opt } from "@/lib/img";

// "What is inside" for a kit or combo: each product with its photo, name and size, linked to its own page.
export default function Inside({ items = [], gift = "" }) {
  if (!items.length) return null;
  return (
    <section className="om-inside" aria-labelledby="h-inside">
      <h3 className="om-sech" id="h-inside">What is inside</h3>
      <ul>
        {items.map((i) => (
          <li key={i.slug}>
            <Link href={`/products/${i.slug}`}>
              <span className="th">{i.image && <img src={opt(i.image, 160)} alt="" loading="lazy" decoding="async" />}</span>
              <span className="tx"><b>{i.name}</b>{i.net && <small>{i.net}</small>}</span>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
            </Link>
          </li>
        ))}
        {gift && <li className="gift"><span className="th gift-i" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 9h16v4H4zM6 13v7h12v-7M12 9v11M12 9c-2 0-4-1-4-3s3-2 4 1c1-3 4-3 4-1s-2 3-4 3z" /></svg></span><span className="tx"><b>Free {gift}</b></span></li>}
      </ul>
    </section>
  );
}
