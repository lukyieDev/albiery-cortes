import Link from "next/link";
import { atualizarStatus, diasDisponiveis, servicosAtivos } from "@/lib/agenda";
import { lerConfig, pixConfigurado } from "@/lib/config";
import { Agendar } from "./Agendar";

export default async function Inicio() {
  await atualizarStatus();
  const [config, servicos, dias] = await Promise.all([lerConfig(), servicosAtivos(), diasDisponiveis()]);
  const disponivel = pixConfigurado(config) && servicos.length > 0;

  return (
    <>
      <header className="topo">
        <div>
          <span className="marca">{config.nome_barbearia}</span>
          <Link href="/fidelidade" className="botao pequeno">Meu cartão fidelidade</Link>
        </div>
      </header>
      <main>
        <h1>Agende seu horário</h1>
        {disponivel ? (
          <>
            <p className="suave">O horário só é confirmado depois do pagamento por Pix.</p>
            <Agendar servicos={servicos} dias={dias} />
          </>
        ) : (
          <p className="vazio">O agendamento online ainda não está disponível. Volte em breve!</p>
        )}
      </main>
    </>
  );
}
