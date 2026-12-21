export default function manifest() {
  return { name: "OOMPH", short_name: "OOMPH", description: "Skin and hair care for the bits everyone has and nobody talks about.", start_url: "/", display: "standalone", background_color: "#FFF9F1", theme_color: "#FF6A2C",
    icons: [{ src: "/brand/app-icon-512.png", sizes: "512x512", type: "image/png" }, { src: "/brand/favicon.svg", sizes: "any", type: "image/svg+xml" }] };
}
