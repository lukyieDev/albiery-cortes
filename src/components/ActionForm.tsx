"use client";

import { startTransition, useActionState, useEffect, useRef, type FormEvent, type ReactNode } from "react";

export type Resposta = { erro?: string; ok?: string };

type Props = {
  acao: (anterior: Resposta, dados: FormData) => Promise<Resposta>;
  children: ReactNode;
  className?: string;
  /** Limpa os campos depois de salvar (formulários de "adicionar"). */
  limpar?: boolean;
  /** Pergunta antes de enviar. */
  confirmar?: string;
};

export function ActionForm({ acao, children, className, limpar, confirmar }: Props) {
  const [estado, enviar, enviando] = useActionState(acao, {});
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (limpar && estado.ok) ref.current?.reset();
  }, [estado, limpar]);

  // Envio manual para o React não apagar o que foi digitado quando há erro.
  function aoEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (confirmar && !window.confirm(confirmar)) return;
    const botao = (evento.nativeEvent as SubmitEvent).submitter;
    const dados = new FormData(evento.currentTarget, botao);
    startTransition(() => enviar(dados));
  }

  return (
    <form ref={ref} method="post" className={className} onSubmit={aoEnviar}>
      <fieldset disabled={enviando}>{children}</fieldset>
      {estado.erro && <p className="aviso erro" role="alert">{estado.erro}</p>}
      {estado.ok && <p className="aviso ok" role="status">{estado.ok}</p>}
    </form>
  );
}
