import { ActionForm } from "@/components/ActionForm";
import { Campo } from "@/components/Campo";
import type { Servico } from "@/lib/agenda";
import { exigirAdmin } from "@/lib/auth";
import { consultar } from "@/lib/db";
import { dinheiro } from "@/lib/formato";
import { excluirServico, salvarServico } from "../../actions";

function Campos({ servico }: { servico?: Servico }) {
  return (
    <>
      <label>Nome<Campo name="nome" mascara="texto" defaultValue={servico?.nome} placeholder="Corte masculino" required /></label>
      <label>
        Descrição (o cliente vê ao escolher)
        <textarea name="descricao" rows={2} defaultValue={servico?.descricao} maxLength={200} placeholder="Máquina e tesoura, com acabamento" />
      </label>
      <label>
        Preço (R$)
        <Campo name="preco" mascara="dinheiro" defaultValue={servico ? String(servico.preco) : ""} placeholder="35,00" required />
      </label>
    </>
  );
}

export default async function Servicos() {
  await exigirAdmin();
  const servicos = await consultar<Servico>("SELECT * FROM servicos ORDER BY preco, nome");

  return (
    <>
      <h1>Serviços</h1>
      <p className="suave">Toque em um serviço para editar.</p>

      {servicos.map((s) => (
        <details key={s.id} className="cartao">
          <summary>
            {s.nome} · {dinheiro(s.preco)} {!s.ativo && <span className="etiqueta">Oculto</span>}
          </summary>
          <ActionForm acao={salvarServico}>
            <input type="hidden" name="id" value={s.id} />
            <Campos servico={s} />
            <label className="marcar">
              <input type="checkbox" name="ativo" defaultChecked={Boolean(s.ativo)} /> Visível para os clientes
            </label>
            <button className="botao primario cheio">Salvar</button>
          </ActionForm>
          <ActionForm acao={excluirServico} confirmar={`Excluir o serviço "${s.nome}"?`}>
            <input type="hidden" name="id" value={s.id} />
            <button className="botao pequeno perigo cheio">Excluir</button>
          </ActionForm>
        </details>
      ))}

      <h2>Novo serviço</h2>
      <div className="cartao">
        <ActionForm acao={salvarServico} limpar>
          <Campos />
          <button className="botao primario cheio">Adicionar serviço</button>
        </ActionForm>
      </div>
    </>
  );
}
