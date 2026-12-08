"use server";

import { redirect } from "next/navigation";
import type { Resposta } from "@/components/ActionForm";
import { reservar, servicosAtivos } from "@/lib/agenda";
import { lerConfig, pixConfigurado } from "@/lib/config";
import { cadastrar, clientePorTelefone } from "@/lib/fidelidade";
import { lerCelular, lerNome } from "@/lib/formato";
import { abrirSessao, clienteLogado, fecharSessao } from "@/lib/sessao-cliente";

export type Entrada = {
  erro?: string;
  /** Número que ainda não tem cadastro: a tela passa a pedir o nome. */
  pedirNome?: string;
};

export async function entrarCliente(_: Entrada, dados: FormData): Promise<Entrada> {
  const telefone = lerCelular(String(dados.get("telefone") ?? ""));
  if (!telefone) return { erro: "Informe um celular válido, com DDD." };

  if (!(await clientePorTelefone(telefone))) {
    const nome = lerNome(String(dados.get("nome") ?? ""));
    if (!nome) {
      return { pedirNome: telefone, erro: dados.has("nome") ? "Informe seu nome, usando apenas letras." : undefined };
    }
    await cadastrar(nome, telefone);
  }
  await abrirSessao(telefone);
  redirect("/");
}

export async function sairCliente(): Promise<void> {
  await fecharSessao();
  redirect("/");
}

export async function agendar(_: Resposta, dados: FormData): Promise<Resposta> {
  const cliente = await clienteLogado();
  if (!cliente) redirect("/");

  if (!pixConfigurado(await lerConfig())) return { erro: "O agendamento online ainda não está disponível." };
  const servico = (await servicosAtivos()).find((s) => s.id === Number(dados.get("servico")));
  if (!servico) return { erro: "Escolha um serviço." };

  const resultado = await reservar({
    nome: cliente.nome,
    telefone: cliente.telefone,
    servico,
    data: String(dados.get("data")),
    inicio: Number(dados.get("inicio")),
  });
  if ("erro" in resultado) return resultado;
  redirect(`/agendamento/${resultado.token}`);
}
