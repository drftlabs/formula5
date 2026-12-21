"use client";
import { useEffect } from "react";
// Marks this browser as staff so analytics and ad tags stay off for the team. Rendered inside the admin panel.
export default function StaffMark() { useEffect(() => { try { localStorage.setItem("om_staff", "1"); } catch {} }, []); return null; }
