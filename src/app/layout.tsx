import type { Metadata, Viewport } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { PwaSetup } from "@/components/pwa-setup";

// Tipografia: Fraunces (títulos elegantes) + Plus Jakarta Sans (texto, muito legível)
const title = Fraunces({ variable: "--font-title", subsets: ["latin"], weight: ["500", "600", "700"] });
const body = Plus_Jakarta_Sans({ variable: "--font-body", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Nurse Study", template: "%s · Nurse Study" },
  description: "Sua parceira de estudos em Enfermagem: tutor de voz, provas, estágio e carreira.",
  applicationName: "Nurse Study",
  appleWebApp: { capable: true, title: "Nurse Study", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  // Ocupa a tela toda no iPhone instalado (respeitando o "entalhe" e a barra inferior)
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf7ff" },
    { media: "(prefers-color-scheme: dark)", color: "#150f27" },
  ],
};

// Aplica o tema salvo (ou o do celular) antes da página aparecer, sem "piscar".
const themeScript = `(function(){try{var t=localStorage.getItem("theme");if(!t){t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" data-theme="light" suppressHydrationWarning className={`${title.variable} ${body.variable} antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh font-sans">
        <PwaSetup />
        {children}
      </body>
    </html>
  );
}
