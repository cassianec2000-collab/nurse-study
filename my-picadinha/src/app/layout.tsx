import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";

export const metadata: Metadata = {
  title: { default: "My Picadinha", template: "%s · My Picadinha" },
  description: "Seu diário carinhoso do tratamento com tirzepatida 💜",
  applicationName: "My Picadinha",
  appleWebApp: { capable: true, title: "Picadinha", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  robots: { index: false, follow: false }, // app de amigas: fora do Google
};

export const viewport: Viewport = {
  viewportFit: "cover",
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6fbfa" },
    { media: "(prefers-color-scheme: dark)", color: "#11181f" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className="antialiased">
      <body className="min-h-dvh font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
