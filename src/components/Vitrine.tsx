import Link from "next/link";
import { Icone } from "./Icones";

type Props = {
  nome: string;
  /** Mostra os links do cliente (só depois que ele entra). */
  atual?: "agendar" | "fidelidade" | "nenhum";
};

/** Topo preto com a logo, usado nas páginas do cliente e no login do barbeiro. */
export function Vitrine({ nome, atual }: Props) {
  return (
    <header className="vitrine">
      <Link href="/" className="logo">
        <img src="/logo.jpg" alt={nome} width={150} height={150} />
      </Link>
      {atual && (
        <nav>
          <Link href="/" aria-current={atual === "agendar" ? "page" : undefined}>
            <Icone nome="agenda" tamanho={16} /> Agendar
          </Link>
          <Link href="/fidelidade" aria-current={atual === "fidelidade" ? "page" : undefined}>
            <Icone nome="cartao" tamanho={16} /> Fidelidade
          </Link>
        </nav>
      )}
    </header>
  );
}
