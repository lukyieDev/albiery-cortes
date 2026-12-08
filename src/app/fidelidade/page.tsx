import { redirect } from "next/navigation";
import { Carimbos } from "@/components/Cartao";
import { Vitrine } from "@/components/Vitrine";
import { lerConfig } from "@/lib/config";
import { CORTES_PARA_GANHAR } from "@/lib/fidelidade";
import { clienteLogado } from "@/lib/sessao-cliente";

export default async function Fidelidade() {
  const cliente = await clienteLogado();
  if (!cliente) redirect("/");
  const config = await lerConfig();
  const faltam = CORTES_PARA_GANHAR - cliente.carimbos;

  return (
    <>
      <Vitrine nome={config.nome_barbearia} atual="fidelidade" />
      <main>
        <div className="centro">
          <h1>Cartão fidelidade</h1>
          <p className="suave">A cada {CORTES_PARA_GANHAR} cortes, o próximo é por nossa conta.</p>
        </div>
        <div className="vip">
          <p className="sobre">Cliente fidelidade</p>
          <h3>{cliente.nome.split(" ")[0]}</h3>
          <Carimbos marcados={cliente.carimbos} total={CORTES_PARA_GANHAR} />
          <p>{faltam === 1 ? "Falta 1 corte" : `Faltam ${faltam} cortes`} para ganhar um grátis.</p>
          {cliente.gratis > 0 && (
            <p className="aviso ok">
              Você tem {cliente.gratis === 1 ? "1 corte grátis" : `${cliente.gratis} cortes grátis`} para usar!
            </p>
          )}
        </div>
      </main>
    </>
  );
}
