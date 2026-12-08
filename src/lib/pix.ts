// Gera o "Pix Copia e Cola" (BR Code, padrão do Banco Central) com o valor já preenchido.
export type TipoChave = "celular" | "cpf" | "cnpj" | "email" | "aleatoria";

/** Confere os dois dígitos verificadores de CPF e CNPJ. */
function verificadoresCertos(documento: string, pesoMaximo: number): boolean {
  if (/^(.)\1+$/.test(documento)) return false;
  const digito = (base: string) => {
    let soma = 0;
    for (let i = base.length - 1, peso = 2; i >= 0; i--, peso = peso === pesoMaximo ? 2 : peso + 1) {
      soma += (base.charCodeAt(i) - 48) * peso; // vale também para o CNPJ com letras
    }
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };
  const base = documento.slice(0, -2);
  const primeiro = digito(base);
  return documento.slice(-2) === `${primeiro}${digito(base + primeiro)}`;
}

/** Ajusta a chave para o formato que os bancos esperam. Retorna null se inválida. */
export function normalizarChave(tipo: TipoChave, chave: string): string | null {
  const texto = chave.trim();
  const digitos = texto.replace(/\D/g, "");
  switch (tipo) {
    case "celular": {
      const local = digitos.length === 13 && digitos.startsWith("55") ? digitos.slice(2) : digitos;
      return local.length === 11 ? `+55${local}` : null;
    }
    case "cpf":
      return digitos.length === 11 && verificadoresCertos(digitos, 11) ? digitos : null;
    case "cnpj": {
      const cnpj = texto.toUpperCase().replace(/[^A-Z0-9]/g, "");
      return /^[A-Z0-9]{12}\d{2}$/.test(cnpj) && verificadoresCertos(cnpj, 9) ? cnpj : null;
    }
    case "email":
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(texto) && texto.length <= 77 ? texto.toLowerCase() : null;
    case "aleatoria":
      return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(texto)
        ? texto.toLowerCase()
        : null;
    default:
      return null;
  }
}

function campo(id: string, valor: string): string {
  return id + String(valor.length).padStart(2, "0") + valor;
}

function semAcento(texto: string, max: number): string {
  return texto
    .normalize("NFD")
    .replace(/[^A-Za-z0-9 ]/g, "")
    .trim()
    .toUpperCase()
    .slice(0, max);
}

export function crc16(texto: string): string {
  let crc = 0xffff;
  for (let i = 0; i < texto.length; i++) {
    crc ^= texto.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
      crc &= 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export function gerarPix(dados: { chave: string; nome: string; cidade: string; centavos: number }): string {
  const corpo =
    campo("00", "01") +
    campo("26", campo("00", "br.gov.bcb.pix") + campo("01", dados.chave)) +
    campo("52", "0000") +
    campo("53", "986") +
    campo("54", (dados.centavos / 100).toFixed(2)) +
    campo("58", "BR") +
    campo("59", semAcento(dados.nome, 25)) +
    campo("60", semAcento(dados.cidade, 15)) +
    campo("62", campo("05", "***")) +
    "6304";
  return corpo + crc16(corpo);
}
