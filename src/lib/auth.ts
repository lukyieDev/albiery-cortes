import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE = "admin";
const VALIDADE_DIAS = 30;

function ambiente() {
  const senha = process.env.ADMIN_PASSWORD;
  const segredo = process.env.SESSION_SECRET;
  return senha && segredo ? { senha, segredo } : null;
}

const hash = (texto: string) => createHash("sha256").update(texto).digest();

// A senha entra na assinatura: trocar a senha derruba os logins antigos.
function assinar(expira: string, env: { senha: string; segredo: string }): string {
  return createHmac("sha256", env.segredo).update(`${expira}.${env.senha}`).digest("hex");
}

export async function entrarComSenha(tentativa: string): Promise<string | null> {
  const env = ambiente();
  if (!env) return "Configure ADMIN_PASSWORD e SESSION_SECRET no servidor.";
  if (!timingSafeEqual(hash(tentativa), hash(env.senha))) {
    await new Promise((r) => setTimeout(r, 1000)); // atrasa tentativas em sequência
    return "Senha incorreta.";
  }
  const expira = String(Date.now() + VALIDADE_DIAS * 86_400_000);
  (await cookies()).set(COOKIE, `${expira}.${assinar(expira, env)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: VALIDADE_DIAS * 86_400,
    path: "/",
  });
  return null;
}

export async function ehAdmin(): Promise<boolean> {
  const env = ambiente();
  const valor = (await cookies()).get(COOKIE)?.value;
  if (!env || !valor) return false;
  const [expira, assinatura = ""] = valor.split(".");
  return Number(expira) > Date.now() && timingSafeEqual(hash(assinatura), hash(assinar(expira, env)));
}

/** Chamar em TODA página e ação do painel. */
export async function exigirAdmin(): Promise<void> {
  if (!(await ehAdmin())) redirect("/admin/login");
}

export async function encerrarSessao(): Promise<void> {
  (await cookies()).delete(COOKIE);
}
