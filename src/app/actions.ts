"use server";

import { redirect } from "next/navigation";
import type { Resposta } from "@/components/ActionForm";
import { reservar, servicosAtivos } from "@/lib/agenda";
import { lerConfig, pixConfigurado } from "@/lib/config";
import { clientePorTelefone } from "@/lib/fidelidade";
import { lerTelefone } from "@/lib/formato";

export async function agendar(_: Resposta, dados: FormData): Promise<Resposta> {
  const nome = String(dados.get("nome") ?? "").trim().slice(0, 60);
  const telefone = lerTelefone(String(dados.get("telefone") ?? ""));
  if (nome.length < 2) return { erro: "Informe seu nome." };
  if (!telefone) return { erro: "Informe um WhatsApp válido, com DDD." };

  if (!pixConfigurado(await lerConfig())) return { erro: "O agendamento online ainda não está disponível." };
  const servico = (await servicosAtivos()).find((s) => s.id === Number(dados.get("servico")));
  if (!servico) return { erro: "Escolha um serviço." };

  const resultado = await reservar({
    nome,
    telefone,
    servico,
    data: String(dados.get("data")),
    inicio: Number(dados.get("inicio")),
  });
  if ("erro" in resultado) return resultado;
  redirect(`/agendamento/${resultado.token}`);
}

export type ConsultaCartao = {
  erro?: string;
  cartao?: { nome: string; carimbos: number; gratis: number };
};

export async function consultarCartao(_: ConsultaCartao, dados: FormData): Promise<ConsultaCartao> {
  const telefone = lerTelefone(String(dados.get("telefone") ?? ""));
  if (!telefone) return { erro: "Informe um número válido, com DDD." };
  const cliente = await clientePorTelefone(telefone);
  if (!cliente) return { erro: "Não encontramos um cartão com esse número. Peça o cadastro na barbearia." };
  // Só o primeiro nome: qualquer pessoa pode digitar um telefone aqui.
  return { cartao: { nome: cliente.nome.split(" ")[0], carimbos: cliente.carimbos, gratis: cliente.gratis } };
}
