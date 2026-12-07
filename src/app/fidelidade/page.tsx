import Link from "next/link";
import { lerConfig } from "@/lib/config";
import { Consulta } from "./Consulta";

export default async function Fidelidade() {
  const config = await lerConfig();
  return (
    <>
      <header className="topo">
        <div>
          <Link href="/" className="marca">{config.nome_barbearia}</Link>
          <Link href="/" className="botao pequeno">Agendar</Link>
        </div>
      </header>
      <main>
        <h1>Cartão fidelidade</h1>
        <p className="suave">A cada 10 cortes, você ganha 1 grátis.</p>
        <Consulta />
      </main>
    </>
  );
}
