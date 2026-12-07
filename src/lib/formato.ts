export function dinheiro(centavos: number): string {
  return (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/** Aceita "35", "35,50", "35.50" ou "1.200,00". Retorna centavos ou null. */
export function lerDinheiro(texto: string): number | null {
  let t = texto.replace(/R\$|\s/g, "");
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(t)) return null;
  return Math.round(Number(t) * 100);
}

/** Guarda só DDD + número (10 ou 11 dígitos). Retorna null se inválido. */
export function lerTelefone(texto: string): string | null {
  let d = texto.replace(/\D/g, "");
  if (d.length >= 12 && d.startsWith("55")) d = d.slice(2);
  return d.length === 10 || d.length === 11 ? d : null;
}

export function telefone(digitos: string): string {
  return digitos.replace(/^(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3");
}

export function linkWhatsApp(digitos: string, mensagem: string): string {
  return `https://wa.me/55${digitos}?text=${encodeURIComponent(mensagem)}`;
}
