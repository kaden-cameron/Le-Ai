"use client";
import Link from "next/link";
import { useUser } from "./useUser";
import { getSupabase } from "@/lib/supabase/client";

export function Header() {
  const { user, enabled } = useUser();
  return (
    <header className="site">
      <div className="wrap">
        <Link href="/" className="brand" aria-label="Lê Pra Mim, página inicial">
          Lê Pra Mim
        </Link>
        <nav aria-label="Menu principal">
          <ul>
            <li><Link href="/">Analisar documento</Link></li>
            <li><Link href="/sobre">Como funciona</Link></li>
            <li><Link href="/privacidade">Privacidade</Link></li>
            {enabled && user && <li><Link href="/minhas-analises">Minhas análises</Link></li>}
            {enabled && !user && <li><Link href="/entrar">Entrar</Link></li>}
            {enabled && user && (
              <li>
                <a href="#" onClick={async (e) => { e.preventDefault(); await getSupabase()?.auth.signOut(); window.location.href = "/"; }}>
                  Sair
                </a>
              </li>
            )}
          </ul>
        </nav>
      </div>
    </header>
  );
}
