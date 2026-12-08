"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Resposta } from "@/components/ActionForm";
import * as agenda from "@/lib/agenda";
import { encerrarSessao, entrarComSenha, exigirAdmin } from "@/lib/auth";
import { gravarConfig } from "@/lib/config";
import { consultar, db, executar } from "@/lib/db";
import * as fidelidade from "@/lib/fidelidade";
import { lerCelular, lerDinheiro, lerNome, lerTelefone } from "@/lib/formato";
import { normalizarChave, type TipoChave } from "@/lib/pix";
import { agora, dataValida, lerHora, somarDias } from "@/lib/tempo";

const texto = (dados: FormData, campo: string, max = 80) => String(dados.get(campo) ?? "").trim().slice(0, max);
const id = (dados: FormData) => Number(dados.get("id"));
/** Datas que o painel aceita: de hoje até um ano à frente. */
function dataFutura(data: string): boolean {
  const hoje = agora().data;
  return dataValida(data) && data >= hoje && data <= somarDias(hoje, 365);
}

/** Exige login, executa e atualiza as telas do painel. */
async function comoAdmin(tarefa: () => Promise<Resposta | void>): Promise<Resposta> {
  await exigirAdmin();
  const resposta = await tarefa();
  revalidatePath("/admin", "layout");
  return resposta ?? {};
}

export async function entrar(_: Resposta, dados: FormData): Promise<Resposta> {
  const erro = await entrarComSenha(String(dados.get("senha") ?? ""));
  if (erro) return { erro };
  redirect("/admin");
}

export async function sair(): Promise<void> {
  await encerrarSessao();
  redirect("/admin/login");
}

/* Agendamentos */

export async function decidirPendente(_: Resposta, dados: FormData): Promise<Resposta> {
  return comoAdmin(async () => {
    const acao = dados.get("acao");
    if (acao === "recusar") return agenda.cancelar(id(dados));
    const ok = acao === "gratis" ? await agenda.confirmarComGratis(id(dados)) : await agenda.confirmar(id(dados));
    if (!ok) return { erro: "Não deu para confirmar: o horário já foi ocupado por outro cliente." };
  });
}

export async function cancelarAgendamento(_: Resposta, dados: FormData): Promise<Resposta> {
  return comoAdmin(() => agenda.cancelar(id(dados)));
}

export async function finalizarAgendamento(_: Resposta, dados: FormData): Promise<Resposta> {
  return comoAdmin(() => agenda.finalizar(id(dados)));
}

export async function novoAgendamento(_: Resposta, dados: FormData): Promise<Resposta> {
  return comoAdmin(async () => {
    const nome = lerNome(texto(dados, "nome", 60));
    const telefone = lerCelular(texto(dados, "telefone"));
    const data = texto(dados, "data");
    const inicio = lerHora(texto(dados, "hora"));
    const [servico] = await consultar<agenda.Servico>("SELECT * FROM servicos WHERE id = ?", [Number(dados.get("servico"))]);
    if (!nome || !telefone) return { erro: "Informe o nome (só letras) e um celular com DDD." };
    if (!servico || !dataFutura(data) || inicio === null) return { erro: "Informe serviço, data (de hoje em diante) e hora." };
    if (!(await agenda.agendarDireto({ nome, telefone, servico, data, inicio }))) {
      return { erro: "Já existe um agendamento nesse horário." };
    }
    return { ok: "Agendamento criado." };
  });
}

/* Fidelidade */

export async function cadastrarCliente(_: Resposta, dados: FormData): Promise<Resposta> {
  return comoAdmin(async () => {
    const nome = lerNome(texto(dados, "nome", 60));
    const telefone = lerCelular(texto(dados, "telefone"));
    if (!nome || !telefone) return { erro: "Informe o nome (só letras) e um celular com DDD." };
    if (!(await fidelidade.cadastrar(nome, telefone))) return { erro: "Esse número já tem cartão." };
    return { ok: "Cliente cadastrado." };
  });
}

export async function mexerCartao(_: Resposta, dados: FormData): Promise<Resposta> {
  return comoAdmin(async () => {
    switch (dados.get("acao")) {
      case "carimbar":
        return fidelidade.carimbar(id(dados));
      case "desfazer":
        return fidelidade.desfazer(id(dados));
      case "usar":
        return fidelidade.usarGratis(id(dados));
      case "remover":
        return fidelidade.remover(id(dados));
    }
  });
}

export async function carimbarAtendimento(_: Resposta, dados: FormData): Promise<Resposta> {
  return comoAdmin(() => fidelidade.carimbarAtendimento(id(dados)));
}

/* Serviços */

export async function salvarServico(_: Resposta, dados: FormData): Promise<Resposta> {
  return comoAdmin(async () => {
    const nome = texto(dados, "nome", 60);
    const descricao = texto(dados, "descricao", 200);
    const preco = lerDinheiro(texto(dados, "preco"));
    if (!/\p{L}/u.test(nome)) return { erro: "Dê um nome ao serviço." };
    if (!preco) return { erro: "Informe um preço maior que zero, por exemplo 35,00." };
    if (dados.get("id")) {
      await executar("UPDATE servicos SET nome = ?, descricao = ?, preco = ?, ativo = ? WHERE id = ?", [
        nome, descricao, preco, dados.get("ativo") ? 1 : 0, id(dados),
      ]);
    } else {
      await executar("INSERT INTO servicos (nome, descricao, preco) VALUES (?, ?, ?)", [nome, descricao, preco]);
    }
    return { ok: "Serviço salvo." };
  });
}

export async function excluirServico(_: Resposta, dados: FormData): Promise<Resposta> {
  return comoAdmin(async () => {
    // Os agendamentos guardam nome e preço, então o histórico não se perde.
    await executar("DELETE FROM servicos WHERE id = ?", [id(dados)]);
  });
}

/* Horários */

export async function salvarHorarios(_: Resposta, dados: FormData): Promise<Resposta> {
  return comoAdmin(async () => {
    const dias = [];
    for (let dia = 0; dia < 7; dia++) {
      const aberto = Boolean(dados.get(`aberto${dia}`));
      const inicio = lerHora(texto(dados, `inicio${dia}`));
      const fim = lerHora(texto(dados, `fim${dia}`));
      if (inicio === null || fim === null || (aberto && fim <= inicio)) {
        return { erro: "Confira os horários: o fim precisa ser depois do início." };
      }
      dias.push({
        sql: "UPDATE horarios SET aberto = ?, inicio = ?, fim = ? WHERE dia = ?",
        args: [aberto ? 1 : 0, inicio, fim, dia],
      });
    }
    const intervalo = Number(dados.get("intervalo"));
    const reserva = Number(dados.get("reserva_minutos"));
    const antecedencia = Number(dados.get("dias_antecedencia"));
    const entre = (n: number, min: number, max: number) => Number.isInteger(n) && n >= min && n <= max;
    if (!entre(intervalo, 15, 240) || !entre(reserva, 5, 1440) || !entre(antecedencia, 1, 60)) {
      return { erro: "Confira o intervalo, o prazo da reserva e a antecedência." };
    }
    await (await db()).batch(dias, "write");
    await gravarConfig({
      intervalo: String(intervalo),
      reserva_minutos: String(reserva),
      dias_antecedencia: String(antecedencia),
    });
    return { ok: "Horários salvos." };
  });
}

export async function mexerFolga(_: Resposta, dados: FormData): Promise<Resposta> {
  return comoAdmin(async () => {
    const data = texto(dados, "data");
    if (!dataValida(data)) return { erro: "Escolha uma data." };
    if (dados.get("acao") === "remover") {
      await executar("DELETE FROM folgas WHERE data = ?", [data]);
      return;
    }
    if (!dataFutura(data)) return { erro: "Escolha uma data de hoje em diante." };
    await executar("INSERT OR IGNORE INTO folgas (data) VALUES (?)", [data]);
    return { ok: "Dia fechado. Agendamentos já feitos nessa data continuam na agenda." };
  });
}

/* Ajustes */

export async function salvarAjustes(_: Resposta, dados: FormData): Promise<Resposta> {
  return comoAdmin(async () => {
    const nome_barbearia = texto(dados, "nome_barbearia", 40);
    const whatsapp = lerTelefone(texto(dados, "whatsapp"));
    const pix_tipo = texto(dados, "pix_tipo") as TipoChave;
    const pix_chave = normalizarChave(pix_tipo, texto(dados, "pix_chave"));
    const pix_nome = texto(dados, "pix_nome", 25);
    const pix_cidade = lerNome(texto(dados, "pix_cidade", 15));
    if (!nome_barbearia) return { erro: "Informe o nome da barbearia." };
    if (!whatsapp) return { erro: "WhatsApp inválido. Use DDD + número." };
    if (!pix_chave) return { erro: "A chave Pix não confere com o tipo escolhido." };
    if (!/\p{L}/u.test(pix_nome) || !pix_cidade) return { erro: "Informe o nome do recebedor e a cidade." };
    await gravarConfig({ nome_barbearia, whatsapp, pix_tipo, pix_chave, pix_nome, pix_cidade });
    return { ok: "Ajustes salvos. Faça o teste do Pix abaixo." };
  });
}
