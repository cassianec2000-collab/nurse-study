import type { MetadataRoute } from "next";

// Este arquivo permite "instalar" o Nurse Study na tela inicial do celular (PWA).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Nurse Study",
    short_name: "Nurse Study",
    description: "Sua parceira de estudos em Enfermagem.",
    lang: "pt-BR",
    id: "/",
    start_url: "/",
    scope: "/",
    orientation: "portrait",
    categories: ["education", "medical"],
    display: "standalone",
    background_color: "#faf7ff",
    theme_color: "#6e51c4",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
