import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

// Tudo depende do banco e da hora atual: nada é gerado no build.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Albiery Cortes",
  description: "Agende seu horário na barbearia.",
};

export const viewport: Viewport = { themeColor: "#E5E4E2" };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
