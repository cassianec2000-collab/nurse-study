import type { MetadataRoute } from "next";

// Permite instalar o My Picadinha na tela inicial do celular, como um app
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "My Picadinha",
    short_name: "Picadinha",
    description: "Seu diário carinhoso do tratamento com tirzepatida 💜",
    lang: "pt-BR",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f6fbfa",
    theme_color: "#f6fbfa",
    categories: ["health", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Tomei minha picadinha", url: "/picadinha?registrar=1", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Fotografar meu prato", url: "/fotos?aba=pratos&novo=1", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
