// Product and banner pictures are served through Vercel's image optimizer (/_next/image): resized to the size
// actually needed and converted to WebP, then cached on Vercel's edge. Your Supabase storage is only the origin.
// Set NEXT_PUBLIC_IMG_RAW=1 to bypass (local preview with no internet).
const W = [96, 128, 256, 384, 640, 750, 828, 1080, 1200, 1920];
const snap = (w) => W.find((x) => x >= w) || W[W.length - 1];
// Local product and combo pictures have ready-made small WebP copies (scripts/optimize-images.mjs makes them before each
// build): <name>-384.webp, -640.webp, -1000.webp. They are plain static files on the CDN, so they cost no image-optimiser usage.
const LOCAL = /^(\/(?:products|combos)\/[^?#]+\/\d+)\.(?:jpe?g|png|webp)$/i;
const LW = [384, 640, 1000];
export function opt(src, w = 640, q = 75) {
  if (!src || typeof src !== "string") return src;
  const m = src.match(LOCAL);
  if (m) return `${m[1]}-${LW.find((x) => x >= w) || 1000}.webp`;
  if (process.env.NEXT_PUBLIC_IMG_RAW === "1" || /^data:|\.svg(\?|$)/i.test(src)) return src;
  return `/_next/image?url=${encodeURIComponent(src)}&w=${snap(w)}&q=${q}`;
}
export const srcSet = (src, ws = [384, 640, 828, 1080, 1200], q = 75) => {
  if (!src) return undefined;
  if (typeof src === "string" && LOCAL.test(src)) return LW.map((x) => `${opt(src, x)} ${x}w`).join(", ");
  return ws.map((w) => `${opt(src, w, q)} ${snap(w)}w`).join(", ");
};

// Product galleries can hold videos too (mp4/webm/mov). Anything that needs a still picture uses pics() to skip them.
export const isVideo = (u) => typeof u === "string" && /\.(mp4|m4v|mov|webm|ogv|ogg|mkv|avi|3gp|3g2|mpg|mpeg|wmv|flv|ts)(\?|#|$)/i.test(u);
export const pics = (a) => (Array.isArray(a) ? a.filter((u) => u && !isVideo(u)) : []);

// If the image optimiser cannot serve a picture (quota, size, host), fall back to the original file instead of a blank box.
export function imgFallback(e) {
  const el = e.currentTarget;
  try {
    const u = new URL(el.src, location.href);
    if (u.pathname === "/_next/image" && !el.dataset.fb) { el.dataset.fb = "1"; el.removeAttribute("srcset"); el.src = u.searchParams.get("url"); return true; }
  } catch {}
  el.style.visibility = "hidden";
  return false;
}
