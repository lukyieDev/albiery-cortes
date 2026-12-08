import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

// Fonte de cantos arredondados, baixada no build e servida pelo próprio site.
const fonte = Nunito({ subsets: ["latin"], variable: "--fonte" });

// Tudo depende do banco e da hora atual: nada é gerado no build.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Albiery Cortes",
  description: "Agende seu horário na barbearia.",
};

export const viewport: Viewport = { themeColor: "#010101" };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={fonte.variable}>
      <body>{children}</body>
    </html>
  );
}
