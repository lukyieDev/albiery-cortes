import { randomBytes } from "node:crypto";
import { lerConfig } from "./config";
import { consultar, db, executar } from "./db";
import { agora, dataValida, diaSemana, gerarHorarios, somarDias } from "./tempo";

export type Status = "pendente" | "agendado" | "finalizado" | "cancelado" | "expirado";

export type Agendamento = {
  id: number;
  token: string;
  cliente_nome: string;
  telefone: string;
  servico_nome: string;
  preco: number;
  data: string;
  inicio: number;
  fim: number;
  status: Status;
  expira_em: number;
  gratis: number;
  carimbado: number;
};

export type Servico = { id: number; nome: string; descricao: string; preco: number; ativo: number };
export type Expediente = { dia: number; aberto: number; inicio: number; fim: number };
export type DiaDisponivel = { data: string; horarios: { inicio: number; livre: boolean }[] };

/** Quantas reservas ainda não pagas um mesmo telefone pode segurar. */
const MAX_PENDENTES_POR_TELEFONE = 2;

/** Condição SQL de "ocupa o horário". Recebe 1 parâmetro: o instante atual em ms. */
const ocupa = (t: string) =>
  `(${t}.status IN ('agendado','finalizado') OR (${t}.status = 'pendente' AND ${t}.expira_em > ?))`;

/** Nenhum outro agendamento pode cruzar com o que está sendo confirmado. */
const SEM_CONFLITO = `NOT EXISTS (
  SELECT 1 FROM agendamentos o
  WHERE o.id <> agendamentos.id AND o.data = agendamentos.data
    AND o.inicio < agendamentos.fim AND o.fim > agendamentos.inicio AND ${ocupa("o")}
)`;

/**
 * Passa para "finalizado" os agendados cujo horário já acabou. Roda antes das
 * leituras, então não precisa de tarefa agendada (cron).
 */
export async function atualizarStatus(): Promise<void> {
  const { data, minuto } = agora();
  const passou = "(data < ? OR (data = ? AND fim <= ?))";
  const args = [data, data, minuto];
  await (await db()).batch(
    [
      { sql: `UPDATE agendamentos SET status = 'finalizado' WHERE status = 'agendado' AND ${passou}`, args },
      { sql: `UPDATE agendamentos SET status = 'expirado' WHERE status = 'pendente' AND ${passou}`, args },
    ],
    "write",
  );
}

export async function servicosAtivos(): Promise<Servico[]> {
  return consultar<Servico>("SELECT * FROM servicos WHERE ativo = 1 ORDER BY preco, nome");
}

export async function diasDisponiveis(): Promise<DiaDisponivel[]> {
  const config = await lerConfig();
  const hoje = agora();
  const ultimo = somarDias(hoje.data, Number(config.dias_antecedencia));
  const [expedientes, folgas, ocupados] = await Promise.all([
    consultar<Expediente>("SELECT * FROM horarios"),
    consultar<{ data: string }>("SELECT data FROM folgas WHERE data >= ?", [hoje.data]),
    consultar<{ data: string; inicio: number; fim: number }>(
      `SELECT data, inicio, fim FROM agendamentos a WHERE data BETWEEN ? AND ? AND ${ocupa("a")}`,
      [hoje.data, ultimo, Date.now()],
    ),
  ]);
  const intervalo = Number(config.intervalo);
  const fechados = new Set(folgas.map((f) => f.data));

  const dias: DiaDisponivel[] = [];
  for (let data = hoje.data; data <= ultimo; data = somarDias(data, 1)) {
    const expediente = expedientes.find((e) => e.dia === diaSemana(data));
    if (!expediente?.aberto || fechados.has(data)) continue;
    const horarios = gerarHorarios(expediente.inicio, expediente.fim, intervalo)
      .filter((inicio) => data > hoje.data || inicio > hoje.minuto)
      .map((inicio) => ({
        inicio,
        livre: !ocupados.some((o) => o.data === data && o.inicio < inicio + intervalo && o.fim > inicio),
      }));
    if (horarios.length) dias.push({ data, horarios });
  }
  return dias;
}

type NovoAgendamento = {
  nome: string;
  telefone: string;
  servico: Servico;
  data: string;
  inicio: number;
};

/** Insere somente se o horário estiver livre (uma única instrução, sem corrida). */
async function inserir(
  novo: NovoAgendamento,
  status: "pendente" | "agendado",
  expiraEm: number,
  duracao: number,
): Promise<string | null> {
  const token = randomBytes(16).toString("hex");
  const fim = novo.inicio + duracao;
  const agoraMs = Date.now();
  const limite =
    status === "pendente"
      ? `AND (SELECT COUNT(*) FROM agendamentos p WHERE p.telefone = ? AND p.status = 'pendente' AND p.expira_em > ?) < ${MAX_PENDENTES_POR_TELEFONE}`
      : "";
  const mudou = await executar(
    `INSERT INTO agendamentos
       (token, cliente_nome, telefone, servico_nome, preco, data, inicio, fim, status, expira_em)
     SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
     WHERE NOT EXISTS (
       SELECT 1 FROM agendamentos o
       WHERE o.data = ? AND o.inicio < ? AND o.fim > ? AND ${ocupa("o")}
     ) ${limite}`,
    [
      token, novo.nome, novo.telefone, novo.servico.nome, novo.servico.preco,
      novo.data, novo.inicio, fim, status, expiraEm,
      novo.data, fim, novo.inicio, agoraMs,
      ...(status === "pendente" ? [novo.telefone, agoraMs] : []),
    ],
  );
  return mudou ? token : null;
}

/** Pedido feito pelo cliente: valida o horário e segura a vaga até o pagamento. */
export async function reservar(novo: NovoAgendamento): Promise<{ token: string } | { erro: string }> {
  await atualizarStatus();
  const dia = (await diasDisponiveis()).find((d) => d.data === novo.data);
  if (!dia?.horarios.some((h) => h.inicio === novo.inicio && h.livre)) {
    return { erro: "Esse horário acabou de ficar indisponível. Escolha outro." };
  }
  const config = await lerConfig();
  const expiraEm = Date.now() + Number(config.reserva_minutos) * 60_000;
  const token = await inserir(novo, "pendente", expiraEm, Number(config.intervalo));
  if (token) return { token };
  return {
    erro: "Não foi possível reservar. O horário pode ter sido ocupado, ou você já tem reservas aguardando pagamento.",
  };
}

/** Encaixe feito pelo barbeiro: já entra como agendado. */
export async function agendarDireto(novo: NovoAgendamento): Promise<boolean> {
  if (!dataValida(novo.data)) return false;
  const config = await lerConfig();
  const ok = Boolean(await inserir(novo, "agendado", 0, Number(config.intervalo)));
  await atualizarStatus();
  return ok;
}

export async function confirmar(id: number): Promise<boolean> {
  return Boolean(
    await executar(
      `UPDATE agendamentos SET status = 'agendado' WHERE id = ? AND status = 'pendente' AND ${SEM_CONFLITO}`,
      [id, Date.now()],
    ),
  );
}

/** Confirma sem pagamento, gastando um corte grátis do cartão fidelidade. */
export async function confirmarComGratis(id: number): Promise<boolean> {
  const [confirmado] = await (await db()).batch(
    [
      {
        sql: `UPDATE agendamentos SET status = 'agendado', gratis = 1
              WHERE id = ? AND status = 'pendente'
                AND EXISTS (SELECT 1 FROM clientes c WHERE c.telefone = agendamentos.telefone AND c.gratis > 0)
                AND ${SEM_CONFLITO}`,
        args: [id, Date.now()],
      },
      {
        sql: `UPDATE clientes SET gratis = gratis - 1
              WHERE changes() = 1 AND telefone = (SELECT telefone FROM agendamentos WHERE id = ?)`,
        args: [id],
      },
    ],
    "write",
  );
  return confirmado.rowsAffected === 1;
}

/** O barbeiro encerra o atendimento sem esperar o horário acabar. */
export async function finalizar(id: number): Promise<void> {
  await executar("UPDATE agendamentos SET status = 'finalizado' WHERE id = ? AND status = 'agendado'", [id]);
}

/** Cancela e, se era um corte grátis, devolve o benefício ao cliente. */
export async function cancelar(id: number): Promise<void> {
  await (await db()).batch(
    [
      {
        sql: `UPDATE clientes SET gratis = gratis + 1 WHERE telefone = (
                SELECT telefone FROM agendamentos WHERE id = ? AND gratis = 1 AND status IN ('pendente','agendado'))`,
        args: [id],
      },
      {
        sql: "UPDATE agendamentos SET status = 'cancelado' WHERE id = ? AND status IN ('pendente','agendado')",
        args: [id],
      },
    ],
    "write",
  );
}

/** Horários em aberto e os últimos atendimentos de um cliente. */
export async function doCliente(telefone: string): Promise<{ abertos: Agendamento[]; anteriores: Agendamento[] }> {
  const [abertos, anteriores] = await Promise.all([
    consultar<Agendamento>(
      "SELECT * FROM agendamentos WHERE telefone = ? AND status IN ('pendente','agendado') ORDER BY data, inicio",
      [telefone],
    ),
    consultar<Agendamento>(
      "SELECT * FROM agendamentos WHERE telefone = ? AND status = 'finalizado' ORDER BY data DESC, inicio DESC LIMIT 10",
      [telefone],
    ),
  ]);
  return { abertos, anteriores };
}

export async function porToken(token: string): Promise<Agendamento | undefined> {
  const [a] = await consultar<Agendamento>("SELECT * FROM agendamentos WHERE token = ?", [token]);
  return a;
}
