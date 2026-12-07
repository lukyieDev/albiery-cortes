// Datas são guardadas como "AAAA-MM-DD" e horários como minutos desde 00:00,
// sempre no fuso da barbearia (a Vercel roda em UTC).
export const FUSO = "America/Sao_Paulo";

export const DIAS_SEMANA = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

export function agora(instante = new Date()): { data: string; minuto: number } {
  const partes = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: FUSO,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(instante)
      .map((p) => [p.type, p.value]),
  );
  return {
    data: `${partes.year}-${partes.month}-${partes.day}`,
    minuto: Number(partes.hour) * 60 + Number(partes.minute),
  };
}

export function somarDias(data: string, dias: number): string {
  const d = new Date(`${data}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

export function diaSemana(data: string): number {
  return new Date(`${data}T12:00:00Z`).getUTCDay();
}

export function hora(minuto: number): string {
  const h = String(Math.floor(minuto / 60)).padStart(2, "0");
  const m = String(minuto % 60).padStart(2, "0");
  return `${h}:${m}`;
}

/** "09:30" -> 570. Retorna null se o texto não for um horário. */
export function lerHora(texto: string): number | null {
  const m = /^(\d{2}):(\d{2})$/.exec(texto);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  return h < 24 && min < 60 ? h * 60 + min : null;
}

export function dataValida(data: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data) || Number.isNaN(Date.parse(data))) return false;
  return somarDias(data, 0) === data;
}

/** "2026-12-08" -> "08/12" */
export function diaMes(data: string): string {
  return `${data.slice(8, 10)}/${data.slice(5, 7)}`;
}

/** "2026-12-08" -> "Terça, 08/12" */
export function dataLonga(data: string): string {
  return `${DIAS_SEMANA[diaSemana(data)]}, ${diaMes(data)}`;
}

/** Horários de início que cabem inteiros dentro do expediente. */
export function gerarHorarios(inicio: number, fim: number, intervalo: number): number[] {
  const lista: number[] = [];
  if (intervalo <= 0) return lista;
  for (let m = inicio; m + intervalo <= fim; m += intervalo) lista.push(m);
  return lista;
}
