import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { Header } from "@/components/Header";

export const metadata: Metadata = {
  title: "Lê Pra Mim — entenda seu contrato",
  description: "Envie um contrato de aluguel ou financeiro e receba uma explicação em linguagem simples, com fontes oficiais.",
  robots: { index: true, follow: true },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <a href="#conteudo" className="skip">Pular para o conteúdo</a>
        <Header />
        <main id="conteudo" className="wrap">{children}</main>
        <footer className="site">
          <div className="wrap">
            <p>
              O Lê Pra Mim dá informação e orientação. Não é advogado, escritório de advocacia nem substitui ajuda jurídica profissional.
              Para orientação gratuita, procure a Defensoria Pública do seu estado.
            </p>
            <p><Link href="/privacidade">Privacidade e dados</Link> · <Link href="/sobre">Como funciona</Link></p>
          </div>
        </footer>
      </body>
    </html>
  );
}
