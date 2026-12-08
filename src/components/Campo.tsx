"use client";

import type { ChangeEvent, InputHTMLAttributes } from "react";
import { mascarar, type Mascara } from "@/lib/mascaras";

const CELULAR = { type: "tel", inputMode: "tel", placeholder: "(11) 91234-5678" } as const;

const PADROES: Record<Mascara, InputHTMLAttributes<HTMLInputElement>> = {
  celular: {
    ...CELULAR,
    autoComplete: "tel-national",
    pattern: "\\([1-9]{2}\\) 9\\d{4}-\\d{4}",
    title: "Celular com DDD, por exemplo (11) 91234-5678",
  },
  telefone: { ...CELULAR, pattern: "\\([1-9]{2}\\) \\d{4,5}-\\d{4}", title: "Telefone com DDD" },
  nome: { maxLength: 60, minLength: 2 },
  texto: { maxLength: 60 },
  dinheiro: { inputMode: "numeric", placeholder: "0,00" },
  inteiro: { inputMode: "numeric", pattern: "\\d+", title: "Somente números" },
  cpf: { inputMode: "numeric", placeholder: "000.000.000-00", pattern: "\\d{3}\\.\\d{3}\\.\\d{3}-\\d{2}", title: "CPF completo" },
  cnpj: { placeholder: "00.000.000/0000-00", pattern: "[A-Z0-9]{2}\\.[A-Z0-9]{3}\\.[A-Z0-9]{3}/[A-Z0-9]{4}-\\d{2}", title: "CNPJ completo" },
  email: { type: "email", inputMode: "email", autoCapitalize: "none", maxLength: 77 },
  aleatoria: { autoCapitalize: "none", placeholder: "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx", pattern: "[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}", title: "Chave aleatória completa" },
};

type Props = InputHTMLAttributes<HTMLInputElement> & {
  mascara: Mascara;
  defaultValue?: string;
  onValor?: (valor: string) => void;
};

/** Campo que só aceita o que faz sentido para o tipo dele. */
export function Campo({ mascara, defaultValue = "", onValor, min, max, ...resto }: Props) {
  function aoDigitar(evento: ChangeEvent<HTMLInputElement>) {
    const campo = evento.currentTarget;
    const novo = mascarar(mascara, campo.value);
    if (novo !== campo.value) {
      // Mantém o cursor depois da mesma quantidade de letras e números.
      const cursor = campo.selectionStart;
      const antes = cursor === null ? 0 : campo.value.slice(0, cursor).replace(/[^\p{L}\p{N}]/gu, "").length;
      const noFim = cursor === null || cursor === campo.value.length;
      campo.value = novo;
      if (!noFim && mascara !== "dinheiro" && mascara !== "email") {
        let posicao = 0;
        for (let vistos = 0; posicao < novo.length && vistos < antes; posicao++) {
          if (/[\p{L}\p{N}]/u.test(novo[posicao])) vistos++;
        }
        campo.setSelectionRange(posicao, posicao);
      }
    }
    onValor?.(novo);
  }

  // Número fora da faixa é trazido para o limite quando a pessoa sai do campo.
  function aoSair(evento: ChangeEvent<HTMLInputElement>) {
    const campo = evento.currentTarget;
    if (mascara !== "inteiro" || !campo.value) return;
    const numero = Number(campo.value);
    if (min !== undefined && numero < Number(min)) campo.value = String(min);
    if (max !== undefined && numero > Number(max)) campo.value = String(max);
  }

  return (
    <input
      {...PADROES[mascara]}
      {...resto}
      defaultValue={mascara === "email" ? defaultValue : mascarar(mascara, defaultValue)}
      onChange={aoDigitar}
      onBlur={aoSair}
    />
  );
}
