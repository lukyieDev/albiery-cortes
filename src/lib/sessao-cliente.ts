import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { clientePorTelefone, type Cliente } from "./fidelidade";

// O cliente entra só com o celular. O cookie vale para a visita (some ao fechar
// o navegador e, no máximo, em 2 horas), então o número é pedido a cada acesso.
const COOKIE = "cliente";
const VALIDADE_MS = 2 * 60 * 60 * 1000;

function assinar(telefone: string, expira: string): string {
  const segredo = process.env.SESSION_SECRET;
  if (!segredo) throw new Error("Configure SESSION_SECRET no servidor.");
  return createHmac("sha256", segredo).update(`cliente.${telefone}.${expira}`).digest("hex");
}

export async function abrirSessao(telefone: string): Promise<void> {
  const expira = String(Date.now() + VALIDADE_MS);
  (await cookies()).set(COOKIE, `${telefone}.${expira}.${assinar(telefone, expira)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
}

export async function fecharSessao(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

export async function clienteLogado(): Promise<Cliente | null> {
  const [telefone, expira, assinatura] = (await cookies()).get(COOKIE)?.value.split(".") ?? [];
  if (!telefone || !assinatura || !(Number(expira) > Date.now())) return null;
  const esperada = Buffer.from(assinar(telefone, expira));
  const recebida = Buffer.from(assinatura);
  if (recebida.length !== esperada.length || !timingSafeEqual(recebida, esperada)) return null;
  return (await clientePorTelefone(telefone)) ?? null;
}
