import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AuraKicks",
    short_name: "AuraKicks",
    start_url: "/",
    display: "standalone",
    background_color: "#111111",
    theme_color: "#111111",
    icons: [192, 512].map((size) => ({
      src: "/assets/branding/aurakicks-app-icon-" + size + ".png",
      sizes: size + "x" + size,
      type: "image/png",
    })),
  };
}
