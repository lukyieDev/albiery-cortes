import { ActionForm } from "@/components/ActionForm";
import { Campo } from "@/components/Campo";
import { AutoAtualizar } from "@/components/Atualizacao";
import { Icone } from "@/components/Icones";
import { Quando } from "@/components/Quando";
import { servicosAtivos, type Agendamento } from "@/lib/agenda";
import { exigirAdmin } from "@/lib/auth";
import { consultar } from "@/lib/db";
import { dinheiro, linkWhatsApp, telefone } from "@/lib/formato";
import { agora, dataLonga, hora, somarDias } from "@/lib/tempo";
import { cancelarAgendamento, finalizarAgendamento, novoAgendamento } from "../../actions";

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
        <summary>Marcar um horário manualmente</summary>
        <ActionForm acao={novoAgendamento} limpar>
          <label>Nome<Campo name="nome" mascara="nome" required /></label>
          <label>WhatsApp<Campo name="telefone" mascara="celular" required /></label>
          <label>
            Serviço
            <select name="servico" required>
              {servicos.map((s) => (
                <option key={s.id} value={s.id}>{s.nome} · {dinheiro(s.preco)}</option>
              ))}
            </select>
          </label>
          <label>Data<input name="data" type="date" min={hoje} max={somarDias(hoje, 365)} defaultValue={hoje} required /></label>
          <label>Hora<input name="hora" type="time" required /></label>
          <button className="botao primario cheio">Marcar</button>
        </ActionForm>
      </details>

      {datas.length === 0 && (
        <div className="vazio">
          <Icone nome="agenda" tamanho={34} />
          Nenhum horário marcado.
        </div>
      )}

      {datas.map((data) => (
        <section key={data}>
          <h2>{data === hoje ? "Hoje · " : ""}{dataLonga(data)}</h2>
          {agendados
            .filter((a) => a.data === data)
            .map((a) => (
              <article key={a.id} className="cartao compromisso">
                <Quando inicio={a.inicio} />
                <div className="corpo">
                  <div className="linha">
                    <h3>{a.cliente_nome}</h3>
                    <span className="etiqueta ok">Agendado</span>
                  </div>
                  <p>
                    {a.servico_nome} · <strong>{a.gratis ? "Corte grátis" : dinheiro(a.preco)}</strong>
                    <br />
                    <a className="suave" href={linkWhatsApp(a.telefone, "")} target="_blank" rel="noopener noreferrer">
                      {telefone(a.telefone)}
                    </a>
                  </p>
                  <div className="acoes">
                    <ActionForm
                      acao={finalizarAgendamento}
                      confirmar={
                        a.data > hoje
                          ? `Este horário é só em ${dataLonga(a.data)}. Finalizar o corte de ${a.cliente_nome} mesmo assim?`
                          : `Finalizar o corte de ${a.cliente_nome}?`
                      }
                    >
                      <input type="hidden" name="id" value={a.id} />
                      <button className="botao pequeno primario">Finalizar</button>
                    </ActionForm>
                    <ActionForm acao={cancelarAgendamento} confirmar={`Cancelar o horário de ${a.cliente_nome} às ${hora(a.inicio)}?`}>
                      <input type="hidden" name="id" value={a.id} />
                      <button className="botao pequeno perigo">Cancelar</button>
                    </ActionForm>
                  </div>
                </div>
              </article>
            ))}
        </section>
      ))}
    </>
  );
}
