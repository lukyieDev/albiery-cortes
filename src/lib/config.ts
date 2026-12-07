import { consultar, db } from "./db";
import type { TipoChave } from "./pix";

const PADRAO = {
  nome_barbearia: "Albiery Cortes",
  whatsapp: "",
  pix_tipo: "celular",
  pix_chave: "",
  pix_nome: "",
  pix_cidade: "",
  intervalo: "60",
  reserva_minutos: "30",
  dias_antecedencia: "14",
};

export type Config = Omit<typeof PADRAO, "pix_tipo"> & { pix_tipo: TipoChave };

export async function lerConfig(): Promise<Config> {
  const linhas = await consultar<{ chave: string; valor: string }>("SELECT chave, valor FROM config");
  return { ...PADRAO, ...Object.fromEntries(linhas.map((l) => [l.chave, l.valor])) } as Config;
}

export async function gravarConfig(valores: Partial<Config>): Promise<void> {
  await (await db()).batch(
    Object.entries(valores).map(([chave, valor]) => ({
      sql: "INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT (chave) DO UPDATE SET valor = excluded.valor",
      args: [chave, String(valor)],
    })),
    "write",
  );
}

export function pixConfigurado(c: Config): boolean {
  return Boolean(c.pix_chave && c.pix_nome && c.pix_cidade && c.whatsapp);
}
