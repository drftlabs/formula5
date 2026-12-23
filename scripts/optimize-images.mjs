// Makes small WebP copies of every picture in public/products and public/combos, once.
// Runs before each build (npm "prebuild") and skips files that already have copies, so it is quick.
// Result: shoppers download 15-90 KB images from Vercel's CDN instead of 400 KB originals,
// and Vercel's paid image optimiser is not used for these pictures.
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOTS = ["public/products", "public/combos"];
const SIZES = [384, 640, 1000];
let made = 0;

async function doDir(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { await doDir(p); continue; }
    const m = e.name.match(/^(\d+)\.(jpe?g|png|webp)$/i);
    if (!m) continue;
    const src = sharp(p, { failOn: "none" }).rotate();
    const meta = await src.metadata();
    for (const w of SIZES) {
      const out = path.join(dir, `${m[1]}-${w}.webp`);
      if (fs.existsSync(out) && fs.statSync(out).mtimeMs >= fs.statSync(p).mtimeMs) continue;
      await sharp(p, { failOn: "none" }).rotate().resize({ width: Math.min(w, meta.width || w), withoutEnlargement: true }).webp({ quality: w <= 384 ? 74 : 78 }).toFile(out);
      made++;
    }
  }
}
for (const r of ROOTS) if (fs.existsSync(r)) await doDir(r);
console.log(`optimize-images: ${made} file(s) created`);
