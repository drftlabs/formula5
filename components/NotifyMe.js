"use client";
import { useFormState, useFormStatus } from "react-dom";
import { notifyMe } from "@/lib/actions/forms";

function Go() { const { pending } = useFormStatus(); return <button className="btn alt" disabled={pending}>{pending ? "Saving…" : "Notify me"}</button>; }
export default function NotifyMe({ slug, name }) {
  const [s, act] = useFormState(notifyMe, {});
  if (s?.ok) return <p className="om-notify ok" role="status">Done. We will message you when {name} is back.</p>;
  return (
    <form className="om-notify" action={act}>
      <label htmlFor="nm-c">Sold out for now. Tell us where to reach you.</label>
      <div>
        <input id="nm-c" name="contact" inputMode="email" placeholder="Mobile number or email" autoComplete="email" required />
        <input type="hidden" name="slug" value={slug} />
        <input className="hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
        <Go />
      </div>
      {s?.error && <p className="om-nmsg err" role="alert">{s.error}</p>}
    </form>
  );
}
