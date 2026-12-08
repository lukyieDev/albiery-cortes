import { ActionForm } from "@/components/ActionForm";
import { Icone } from "@/components/Icones";
import { Quando } from "@/components/Quando";
import type { Agendamento } from "@/lib/agenda";
import { exigirAdmin } from "@/lib/auth";
import { consultar } from "@/lib/db";
import { dinheiro } from "@/lib/formato";
import { cadastrarCliente, carimbarAtendimento } from "../../actions";

export default async function Finalizados() {
  await exigirAdmin();
  const lista = await consultar<Agendamento & { cliente_id: number | null }>(
    `SELECT a.*, c.id AS cliente_id FROM agendamentos a
     LEFT JOIN clientes c ON c.telefone = a.telefone
     WHERE a.status = 'finalizado' ORDER BY a.data DESC, a.inicio DESC LIMIT 100`,
  );

  return (
    <>
      <h1>Finalizados</h1>
      <p className="suave">Os 100 atendimentos mais recentes. Se o cliente compareceu, marque o corte no cartão dele.</p>

      {lista.length === 0 && (
        <div className="vazio">
          <Icone nome="tesoura" tamanho={34} />
          Nenhum atendimento finalizado ainda.
        </div>
      )}

      {lista.map((a) => (
        <article key={a.id} className="cartao compromisso">
          <Quando inicio={a.inicio} data={a.data} />
          <div className="corpo">
            <div className="linha">
              <h3>{a.cliente_nome}</h3>
              <span className="etiqueta">Finalizado</span>
            </div>
            <p>
              {a.servico_nome} · <strong>{a.gratis ? "Corte grátis" : dinheiro(a.preco)}</strong>
            </p>
            {a.carimbado ? (
              <p className="suave">
                <Icone nome="certo" tamanho={16} /> Marcado no cartão fidelidade
              </p>
            ) : a.gratis ? null : a.cliente_id ? (
              <ActionForm acao={carimbarAtendimento}>
                <input type="hidden" name="id" value={a.id} />
                <button className="botao pequeno primario">+ Marcar no cartão</button>
              </ActionForm>
            ) : (
              <ActionForm acao={cadastrarCliente}>
                <input type="hidden" name="nome" value={a.cliente_nome} />
                <input type="hidden" name="telefone" value={a.telefone} />
                <button className="botao pequeno">Cadastrar no cartão fidelidade</button>
              </ActionForm>
            )}
          </div>
        </article>
      ))}
    </>
  );
}
