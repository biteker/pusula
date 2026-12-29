import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Pusula — Aile Çalışma & LGS Rehberi",
    short_name: "Pusula",
    description: "7. sınıftan LGS'ye baba-kız Matematik ve çalışma yol arkadaşı",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#faf8f5",
    theme_color: "#0f766e",
    lang: "tr",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
