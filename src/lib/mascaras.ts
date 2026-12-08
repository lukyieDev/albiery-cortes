// O que cada campo deixa digitar. A conferência de verdade é feita no servidor.

export type Mascara =
  | "celular"
  | "telefone"
  | "nome"
  | "texto"
  | "dinheiro"
  | "inteiro"
  | "cpf"
  | "cnpj"
  | "email"
  | "aleatoria";

/** Só os dígitos de um telefone brasileiro, sem o +55 de números colados. */
function digitosTelefone(valor: string): string {
  let d = valor.replace(/\D/g, "");
  if (valor.trim().startsWith("+55") || (d.length === 13 && d.startsWith("55"))) d = d.slice(2);
  return d.slice(0, 11);
}

function formatarTelefone(d: string, corte: number): string {
  if (!d) return "";
  if (d.length <= 2) return `(${d}`;
  const numero = d.slice(2);
  const resto = numero.length > corte ? `${numero.slice(0, corte)}-${numero.slice(corte)}` : numero;
  return `(${d.slice(0, 2)}) ${resto}`;
}

/** Encaixa os caracteres nos grupos, colocando o separador só quando há o próximo. */
function agrupar(texto: string, tamanhos: number[], separadores: string[]): string {
  let saida = "";
  let posicao = 0;
  for (let i = 0; i < tamanhos.length && posicao < texto.length; i++) {
    saida += (i ? separadores[i - 1] : "") + texto.slice(posicao, posicao + tamanhos[i]);
    posicao += tamanhos[i];
  }
  return saida;
}

const semEspacoSobrando = (texto: string) => texto.replace(/^\s+/, "").replace(/\s{2,}/g, " ");

export function mascarar(tipo: Mascara, valor: string): string {
  switch (tipo) {
    case "celular":
      return formatarTelefone(digitosTelefone(valor), 5);
    case "telefone": {
      const d = digitosTelefone(valor);
      return formatarTelefone(d, d.length > 10 ? 5 : 4);
    }
    case "nome":
      return semEspacoSobrando(valor.replace(/[^\p{L}\p{M} .'’-]/gu, ""));
    case "texto":
      return semEspacoSobrando(valor.replace(/[\p{Cc}<>]/gu, ""));
    case "dinheiro": {
      // Digitação como em app de banco: os dois últimos números são os centavos.
      const d = valor.replace(/\D/g, "").replace(/^0+/, "").slice(0, 7);
      if (!d) return "";
      return (Number(d) / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 });
    }
    case "inteiro":
      return valor.replace(/\D/g, "").slice(0, 4);
    case "cpf":
      return agrupar(valor.replace(/\D/g, "").slice(0, 11), [3, 3, 3, 2], [".", ".", "-"]);
    case "cnpj": {
      // Desde 2026 o CNPJ pode ter letras; só os 2 verificadores são sempre números.
      const limpo = valor.toUpperCase().replace(/[^A-Z0-9]/g, "");
      const c = limpo.slice(0, 12) + limpo.slice(12).replace(/\D/g, "").slice(0, 2);
      return agrupar(c, [2, 3, 3, 4, 2], [".", ".", "/", "-"]);
    }
    case "email":
      return valor.replace(/[^A-Za-z0-9.@_+-]/g, "").toLowerCase().slice(0, 77);
    case "aleatoria":
      return agrupar(valor.toLowerCase().replace(/[^0-9a-f]/g, "").slice(0, 32), [8, 4, 4, 4, 12], ["-", "-", "-", "-"]);
  }
}
