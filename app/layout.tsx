// filepath: app/layout.tsx
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "H.A Studio Lead Machine — Busca e Análise Comercial",
  description: "SaaS local para encontrar empresas com baixa presença digital, priorizar oportunidades e gerar abordagens consultivas com IA local.",
  openGraph: {
    title: "H.A Studio Lead Machine",
    description: "Transforme buscas locais em oportunidades comerciais priorizadas.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className="dark">
      <body>{children}</body>
    </html>
  );
}
