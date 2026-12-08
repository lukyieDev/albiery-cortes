import type { ReactNode } from "react";
import { atualizarStatus } from "@/lib/agenda";
import { exigirAdmin } from "@/lib/auth";
import { lerConfig } from "@/lib/config";
import { consultar } from "@/lib/db";
import { sair } from "../actions";
import { Abas } from "./Abas";

export default async function Painel({ children }: { children: ReactNode }) {
  await exigirAdmin();
  await atualizarStatus();
  const [config, [{ total }]] = await Promise.all([
    lerConfig(),
    consultar<{ total: number }>("SELECT COUNT(*) AS total FROM agendamentos WHERE status = 'pendente'"),
  ]);

  return (
    <>
      <header className="barra">
        <div>
          <img src="/logo.jpg" alt="" width={58} height={58} />
          <span className="titulo">
            <small>Painel</small>
            {config.nome_barbearia}
          </span>
          <form action={sair}>
            <button className="botao pequeno">Sair</button>
          </form>
        </div>
      </header>
      <Abas pendentes={total} />
      <main className="largo">{children}</main>
    </>
  );
}
