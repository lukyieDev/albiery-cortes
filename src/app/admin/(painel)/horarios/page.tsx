import { ActionForm } from "@/components/ActionForm";
import { Campo } from "@/components/Campo";
import type { Expediente } from "@/lib/agenda";
import { exigirAdmin } from "@/lib/auth";
import { lerConfig } from "@/lib/config";
import { consultar } from "@/lib/db";
import { DIAS_SEMANA, agora, dataLonga, hora, somarDias } from "@/lib/tempo";
import { mexerFolga, salvarHorarios } from "../../actions";

const INTERVALOS = [
  ["30", "30 minutos"],
  ["45", "45 minutos"],
  ["60", "1 hora"],
  ["90", "1 hora e meia"],
  ["120", "2 horas"],
  ["180", "3 horas"],
];

export default async function Horarios() {
  await exigirAdmin();
  const hoje = agora().data;
  const [config, expedientes, folgas] = await Promise.all([
    lerConfig(),
    consultar<Expediente>("SELECT * FROM horarios ORDER BY dia"),
    consultar<{ data: string }>("SELECT data FROM folgas WHERE data >= ? ORDER BY data", [hoje]),
  ]);

  return (
    <>
      <h1>Horários de atendimento</h1>
      <p className="suave">Marque os dias que abre e de que hora até que hora trabalha.</p>

      <ActionForm acao={salvarHorarios}>
        {expedientes.map((e) => (
          <div key={e.dia} className="dia-expediente">
            <label className="marcar">
              <input type="checkbox" name={`aberto${e.dia}`} defaultChecked={Boolean(e.aberto)} />
              {DIAS_SEMANA[e.dia]}
            </label>
            <input type="time" name={`inicio${e.dia}`} defaultValue={hora(e.inicio)} aria-label={`${DIAS_SEMANA[e.dia]}: abre às`} required />
            <input type="time" name={`fim${e.dia}`} defaultValue={hora(e.fim)} aria-label={`${DIAS_SEMANA[e.dia]}: fecha às`} required />
          </div>
        ))}

        <label>
          Intervalo entre os cortes
          <select name="intervalo" defaultValue={config.intervalo}>
            {INTERVALOS.map(([valor, nome]) => (
              <option key={valor} value={valor}>{nome}</option>
            ))}
          </select>
        </label>
        <label>
          Tempo para o cliente pagar (minutos)
          <Campo name="reserva_minutos" mascara="inteiro" min={5} max={1440} defaultValue={config.reserva_minutos} required />
        </label>
        <label>
          Clientes podem agendar com até quantos dias de antecedência
          <Campo name="dias_antecedencia" mascara="inteiro" min={1} max={60} defaultValue={config.dias_antecedencia} required />
        </label>
        <button className="botao primario cheio">Salvar horários</button>
      </ActionForm>

      <h2>Folgas e feriados</h2>
      <div className="cartao">
        <ActionForm acao={mexerFolga} limpar>
          <label>Fechar em<input type="date" name="data" min={hoje} max={somarDias(hoje, 365)} required /></label>
          <button className="botao cheio">Fechar este dia</button>
        </ActionForm>
      </div>
      {folgas.map((f) => (
        <ActionForm key={f.data} acao={mexerFolga} className="cartao">
          <input type="hidden" name="data" value={f.data} />
          <div className="linha">
            <span>{dataLonga(f.data)}</span>
            <button className="botao pequeno" name="acao" value="remover">Reabrir</button>
          </div>
        </ActionForm>
      ))}
    </>
  );
}
