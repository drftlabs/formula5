"use client";
import { useState } from "react";
// Two-line summary with a "Read more" toggle (product page).
export default function ReadMore({ text }) {
  const [open, setOpen] = useState(false);
  if (!text) return null;
  return (
    <div className="om-rm">
      <p className={"om-pdwhat" + (open ? "" : " clamp")}>{text}</p>
      {text.length > 110 && <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}>{open ? "Read less" : "Read more"}</button>}
    </div>
  );
}
