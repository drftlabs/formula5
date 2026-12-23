/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    formats: ["image/webp"],
    minimumCacheTTL: 31536000,
    remotePatterns: [
      { protocol: "https", hostname: "**.supabase.co" },
      { protocol: "https", hostname: "**.public.blob.vercel-storage.com" },
    ],
  },
  eslint: { ignoreDuringBuilds: true },
  poweredByHeader: false,
  // www / non-www redirect is handled in Vercel > Domains, not here (a second redirect here caused a loop).
  async headers() {
    const longCache = { key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" };
    return [
      ...["products", "combos", "banners", "hero", "brand"].map((d) => ({ source: `/${d}/:path*`, headers: [longCache] })),
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};
module.exports = nextConfig;
