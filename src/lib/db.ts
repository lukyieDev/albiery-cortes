import { createClient, type Client, type InValue } from "@libsql/client";

const ESQUEMA = `
CREATE TABLE IF NOT EXISTS config (
  chave TEXT PRIMARY KEY,
  valor TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS horarios (
  dia INTEGER PRIMARY KEY,
  aberto INTEGER NOT NULL,
  inicio INTEGER NOT NULL,
  fim INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS folgas (
  data TEXT PRIMARY KEY
);
CREATE TABLE IF NOT EXISTS servicos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  descricao TEXT NOT NULL DEFAULT '',
  preco INTEGER NOT NULL,
  ativo INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS agendamentos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  token TEXT NOT NULL UNIQUE,
  cliente_nome TEXT NOT NULL,
  telefone TEXT NOT NULL,
  servico_nome TEXT NOT NULL,
  preco INTEGER NOT NULL,
  data TEXT NOT NULL,
  inicio INTEGER NOT NULL,
  fim INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pendente','agendado','finalizado','cancelado','expirado')),
  expira_em INTEGER NOT NULL DEFAULT 0,
  gratis INTEGER NOT NULL DEFAULT 0,
  carimbado INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_agendamentos_data ON agendamentos (data, status);
CREATE TABLE IF NOT EXISTS clientes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  telefone TEXT NOT NULL UNIQUE,
  carimbos INTEGER NOT NULL DEFAULT 0,
  gratis INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL DEFAULT 0
);
INSERT OR IGNORE INTO horarios (dia, aberto, inicio, fim) VALUES
  (0, 0, 540, 1140), (1, 1, 540, 1140), (2, 1, 540, 1140), (3, 1, 540, 1140),
  (4, 1, 540, 1140), (5, 1, 540, 1140), (6, 1, 540, 1140);
`;

let cliente: Client | undefined;
let esquema: Promise<void> | undefined;

function criarCliente(): Client {
  const url = process.env.TURSO_DATABASE_URL;
  if (url) return createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
  if (process.env.VERCEL) {
    throw new Error("Configure TURSO_DATABASE_URL e TURSO_AUTH_TOKEN nas variáveis de ambiente da Vercel.");
  }
  return createClient({ url: "file:local.db" });
}

export async function db(): Promise<Client> {
  const c = (cliente ??= criarCliente());
  esquema ??= c.executeMultiple(ESQUEMA).catch((erro) => {
    esquema = undefined;
    throw erro;
  });
  await esquema;
  return c;
}

/** SELECT que devolve objetos simples (podem ir para componentes do navegador). */
export async function consultar<T>(sql: string, args: InValue[] = []): Promise<T[]> {
  const r = await (await db()).execute({ sql, args });
  return r.rows.map((linha) => Object.fromEntries(r.columns.map((coluna, i) => [coluna, linha[i]])) as T);
}

/** INSERT/UPDATE/DELETE. Devolve quantas linhas mudaram. */
export async function executar(sql: string, args: InValue[] = []): Promise<number> {
  const r = await (await db()).execute({ sql, args });
  return r.rowsAffected;
}
