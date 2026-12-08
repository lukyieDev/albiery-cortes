import { DIAS_SEMANA, diaMes, diaSemana, hora } from "@/lib/tempo";

/** Bloco com a hora em destaque, usado nos cartões de agendamento do painel. */
export function Quando({ inicio, data }: { inicio: number; data?: string }) {
  return (
    <div className="quando">
      <strong>{hora(inicio)}</strong>
      {data && (
        <span>
          {DIAS_SEMANA[diaSemana(data)].slice(0, 3)} {diaMes(data)}
        </span>
      )}
    </div>
  );
}
