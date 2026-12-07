import { ActionForm } from "@/components/ActionForm";
import { AutoAtualizar } from "@/components/Atualizacao";
import { servicosAtivos, type Agendamento } from "@/lib/agenda";
import { exigirAdmin } from "@/lib/auth";
import { consultar } from "@/lib/db";
import { dinheiro, linkWhatsApp, telefone } from "@/lib/formato";
import { agora, dataLonga, hora } from "@/lib/tempo";
import { cancelarAgendamento, novoAgendamento } from "../../actions";

export default async function Agenda() {
  await exigirAdmin();
  const [servicos, agendados] = await Promise.all([
    servicosAtivos(),
    consultar<Agendamento>("SELECT * FROM agendamentos WHERE status = 'agendado' ORDER BY data, inicio"),
  ]);
  const hoje = agora().data;
  const datas = [...new Set(agendados.map((a) => a.data))];

  return (
    <>
      <AutoAtualizar segundos={60} />
      <h1>Agenda</h1>

      <details className="cartao">
        <summary>+ Marcar um horário manualmente</summary>
        <ActionForm acao={novoAgendamento} limpar>
          <label>Nome<input name="nome" required maxLength={60} /></label>
          <label>WhatsApp<input name="telefone" type="tel" required /></label>
          <label>
            Serviço
            <select name="servico" required>
              {servicos.map((s) => (
                <option key={s.id} value={s.id}>{s.nome} · {dinheiro(s.preco)}</option>
              ))}
            </select>
          </label>
          <label>Data<input name="data" type="date" min={hoje} defaultValue={hoje} required /></label>
          <label>Hora<input name="hora" type="time" required /></label>
          <button className="botao primario cheio">Marcar</button>
        </ActionForm>
      </details>

      {datas.length === 0 && <p className="vazio">Nenhum horário marcado.</p>}

      {datas.map((data) => (
        <section key={data}>
          <h2>{data === hoje ? "Hoje · " : ""}{dataLonga(data)}</h2>
          {agendados
            .filter((a) => a.data === data)
            .map((a) => (
              <article key={a.id} className="cartao">
                <div className="linha">
                  <h3>{hora(a.inicio)} · {a.cliente_nome}</h3>
                  <span className="etiqueta ok">Agendado</span>
                </div>
                <p>
                  {a.servico_nome} · {a.gratis ? "Corte grátis 🎁" : dinheiro(a.preco)}
                  <br />
                  <a href={linkWhatsApp(a.telefone, "")} target="_blank" rel="noopener noreferrer">{telefone(a.telefone)}</a>
                </p>
                <ActionForm acao={cancelarAgendamento} confirmar={`Cancelar o horário de ${a.cliente_nome}?`}>
                  <input type="hidden" name="id" value={a.id} />
                  <button className="botao pequeno perigo">Cancelar</button>
                </ActionForm>
              </article>
            ))}
        </section>
      ))}
    </>
  );
}
