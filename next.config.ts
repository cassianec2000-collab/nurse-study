import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Mantemos o modo de renderização clássico (mais simples de manter).
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
