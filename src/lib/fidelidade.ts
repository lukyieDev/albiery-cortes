import { consultar, db, executar } from "./db";

export const CORTES_PARA_GANHAR = 10;

export type Cliente = {
  id: number;
  nome: string;
  telefone: string;
  carimbos: number;
  gratis: number;
  total: number;
};

// No SET do SQLite todas as expressões enxergam o valor antigo da linha.
const CARIMBAR = `UPDATE clientes SET
  gratis = gratis + (carimbos = ${CORTES_PARA_GANHAR - 1}),
  carimbos = (carimbos + 1) % ${CORTES_PARA_GANHAR},
  total = total + 1`;

export async function listarClientes(): Promise<Cliente[]> {
  return consultar<Cliente>("SELECT * FROM clientes ORDER BY nome COLLATE NOCASE");
}

export async function clientePorTelefone(telefone: string): Promise<Cliente | undefined> {
  const [c] = await consultar<Cliente>("SELECT * FROM clientes WHERE telefone = ?", [telefone]);
  return c;
}

export async function cadastrar(nome: string, telefone: string): Promise<boolean> {
  return Boolean(await executar("INSERT OR IGNORE INTO clientes (nome, telefone) VALUES (?, ?)", [nome, telefone]));
}

export async function carimbar(id: number): Promise<void> {
  await executar(`${CARIMBAR} WHERE id = ?`, [id]);
}

/** Corrige um carimbo marcado por engano. */
export async function desfazer(id: number): Promise<void> {
  await executar(
    `UPDATE clientes SET
       gratis = gratis - (carimbos = 0),
       carimbos = CASE WHEN carimbos > 0 THEN carimbos - 1 ELSE ${CORTES_PARA_GANHAR - 1} END,
       total = total - 1
     WHERE id = ? AND total > 0 AND (carimbos > 0 OR gratis > 0)`,
    [id],
  );
}

export async function usarGratis(id: number): Promise<void> {
  await executar("UPDATE clientes SET gratis = gratis - 1 WHERE id = ? AND gratis > 0", [id]);
}

export async function remover(id: number): Promise<void> {
  await executar("DELETE FROM clientes WHERE id = ?", [id]);
}

/** Carimba a partir de um atendimento finalizado, no máximo uma vez por atendimento. */
export async function carimbarAtendimento(agendamentoId: number): Promise<void> {
  await (await db()).batch(
    [
      {
        sql: `UPDATE agendamentos SET carimbado = 1
              WHERE id = ? AND status = 'finalizado' AND carimbado = 0 AND gratis = 0
                AND EXISTS (SELECT 1 FROM clientes c WHERE c.telefone = agendamentos.telefone)`,
        args: [agendamentoId],
      },
      {
        sql: `${CARIMBAR} WHERE changes() = 1 AND telefone = (SELECT telefone FROM agendamentos WHERE id = ?)`,
        args: [agendamentoId],
      },
    ],
    "write",
  );
}
