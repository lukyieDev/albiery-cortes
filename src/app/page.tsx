import Link from "next/link";
import { Icone } from "@/components/Icones";
import { Quando } from "@/components/Quando";
import { Vitrine } from "@/components/Vitrine";
import { atualizarStatus, diasDisponiveis, doCliente, servicosAtivos } from "@/lib/agenda";
import { lerConfig, pixConfigurado } from "@/lib/config";
import { CORTES_PARA_GANHAR } from "@/lib/fidelidade";
import { dinheiro } from "@/lib/formato";
import { clienteLogado } from "@/lib/sessao-cliente";
import { diaMes } from "@/lib/tempo";
import { sairCliente } from "./actions";
import { Agendar } from "./Agendar";
import { Entrar } from "./Entrar";

export default async function Inicio() {
  await atualizarStatus();
  const [config, cliente] = await Promise.all([lerConfig(), clienteLogado()]);

  if (!cliente) {
    return (
      <>
        <Vitrine nome={config.nome_barbearia} />
        <main style={{ maxWidth: 440 }}>
          <div className="centro">
            <h1>Bem-vindo!</h1>
            <p className="suave" style={{ marginBottom: 20 }}>Entre com seu celular para agendar seu horário.</p>
          </div>
          <Entrar />
        </main>
      </>
    );
  }

  const [servicos, dias, meus] = await Promise.all([servicosAtivos(), diasDisponiveis(), doCliente(cliente.telefone)]);
  const disponivel = pixConfigurado(config) && servicos.length > 0;
  const agoraMs = Date.now();

  return (
    <>
      <Vitrine nome={config.nome_barbearia} atual="agendar" />
      <main>
        <div className="linha saudacao">
          <h1>Olá, {cliente.nome.split(" ")[0]}!</h1>
          <form action={sairCliente}>
            <button className="botao pequeno">Sair</button>
          </form>
        </div>

        <Link href="/fidelidade" className="faixa">
          <Icone nome="presente" tamanho={22} />
          <span>
            <strong>
              {cliente.carimbos} de {CORTES_PARA_GANHAR} cortes
            </strong>
            <small>
              {cliente.gratis > 0 ? "Você tem corte grátis para usar!" : "no seu cartão fidelidade"}
            </small>
          </span>
          <span className="seta">›</span>
        </Link>

        {meus.abertos.length > 0 && (
          <>
            <h2>Seus horários</h2>
            {meus.abertos.map((a) => (
              <Link key={a.id} href={`/agendamento/${a.token}`} className="cartao compromisso clicavel">
                <Quando inicio={a.inicio} data={a.data} />
                <div className="corpo">
                  {a.status === "agendado" ? (
                    <span className="etiqueta ok">Confirmado</span>
                  ) : a.expira_em > agoraMs ? (
                    <span className="etiqueta ouro">Aguardando pagamento</span>
                  ) : (
                    <span className="etiqueta erro">Prazo vencido</span>
                  )}
                  <h3>{a.servico_nome}</h3>
                  <p className="suave">{a.gratis ? "Corte grátis" : dinheiro(a.preco)} · ver detalhes ›</p>
                </div>
              </Link>
            ))}
          </>
        )}

        {disponivel ? (
          <Agendar servicos={servicos} dias={dias} />
        ) : (
          <div className="vazio" style={{ marginTop: 24 }}>
            <Icone nome="tesoura" tamanho={34} />
            O agendamento online ainda não está disponível. Volte em breve!
          </div>
        )}

        {meus.anteriores.length > 0 && (
          <details className="cartao" style={{ marginTop: 36 }}>
            <summary>Seus atendimentos anteriores</summary>
            {meus.anteriores.map((a) => (
              <p key={a.id} className="linha">
                <span>
                  {diaMes(a.data)} · {a.servico_nome}
                </span>
                <span className="suave">{a.gratis ? "Grátis" : dinheiro(a.preco)}</span>
              </p>
            ))}
          </details>
        )}
      </main>
    </>
  );
}
