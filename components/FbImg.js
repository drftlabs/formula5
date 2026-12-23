"use client";
import { imgFallback } from "@/lib/img";
export default function FbImg(props) { return <img {...props} onError={imgFallback} />; }
