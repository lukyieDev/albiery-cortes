import Link from "next/link";
import { ActionForm } from "@/components/ActionForm";
import { AutoAtualizar } from "@/components/Atualizacao";
import { Icone } from "@/components/Icones";
import { Quando } from "@/components/Quando";
import { servicosAtivos, type Agendamento } from "@/lib/agenda";
import { exigirAdmin } from "@/lib/auth";
import { lerConfig, pixConfigurado } from "@/lib/config";
import { consultar } from "@/lib/db";
import { dinheiro, linkWhatsApp, telefone } from "@/lib/formato";
import { decidirPendente } from "../actions";

export default async function Pendentes() {
  await exigirAdmin();
  const [config, servicos, pendentes] = await Promise.all([
    lerConfig(),
    servicosAtivos(),
    consultar<Agendamento & { cortes_gratis: number | null }>(
      `SELECT a.*, c.gratis AS cortes_gratis FROM agendamentos a
       LEFT JOIN clientes c ON c.telefone = a.telefone
       WHERE a.status = 'pendente' ORDER BY a.data, a.inicio`,
    ),
  ]);
  const agoraMs = Date.now();

  return (
    <>
      <AutoAtualizar />
      <h1>Agendamentos pendentes</h1>
      <p className="suave">Confira o comprovante no WhatsApp e no seu banco antes de confirmar.</p>

      {(!pixConfigurado(config) || servicos.length === 0) && (
        <div className="aviso erro">
          <strong>Os clientes ainda não conseguem agendar.</strong> Falta:
          {!pixConfigurado(config) && (
            <p>
              • <Link href="/admin/ajustes">Cadastrar o Pix e o WhatsApp</Link>
            </p>
          )}
          {servicos.length === 0 && (
            <p>
              • <Link href="/admin/servicos">Cadastrar ao menos um serviço</Link>
            </p>
          )}
        </div>
      )}

      {pendentes.length === 0 && (
        <div className="vazio">
          <Icone nome="certo" tamanho={34} />
          Nenhum agendamento aguardando pagamento.
        </div>
      )}

      {pendentes.map((a) => (
        <article key={a.id} className="cartao compromisso">
          <Quando inicio={a.inicio} data={a.data} />
          <div className="corpo">
            {a.expira_em > agoraMs ? (
              <span className="etiqueta ouro">Aguardando · {Math.ceil((a.expira_em - agoraMs) / 60_000)} min</span>
            ) : (
              <span className="etiqueta erro">Prazo vencido</span>
            )}
            <h3>{a.cliente_nome}</h3>
            <p>
              {a.servico_nome} · <strong>{dinheiro(a.preco)}</strong>
              <br />
              <a className="suave" href={linkWhatsApp(a.telefone, "")} target="_blank" rel="noopener noreferrer">
                {telefone(a.telefone)}
              </a>
            </p>
            {Boolean(a.cortes_gratis) && (
              <p className="aviso ok">
                <Icone nome="presente" /> Este cliente tem corte grátis disponível.
              </p>
            )}
            <ActionForm acao={decidirPendente}>
              <input type="hidden" name="id" value={a.id} />
              <div className="acoes">
                <button className="botao primario" name="acao" value="confirmar">Confirmar pagamento</button>
                {Boolean(a.cortes_gratis) && (
                  <button className="botao" name="acao" value="gratis">Usar corte grátis</button>
                )}
                <button className="botao perigo" name="acao" value="recusar">Recusar</button>
              </div>
            </ActionForm>
          </div>
        </article>
      ))}
    </>
  );
}
