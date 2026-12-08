"use client";

import { startTransition, useActionState, useState } from "react";
import { Campo } from "@/components/Campo";
import { lerCelular } from "@/lib/formato";
import { entrarCliente } from "./actions";

export function Entrar() {
  const [telefone, setTelefone] = useState("");
  const [estado, entrar, entrando] = useActionState(entrarCliente, {});
  // Se a pessoa mudar o número, volta a pedir só o celular.
  const primeiraVez = Boolean(estado.pedirNome) && estado.pedirNome === lerCelular(telefone);

  return (
    <form
      method="post"
      className="cartao"
      onSubmit={(e) => {
        e.preventDefault();
        const dados = new FormData(e.currentTarget);
        startTransition(() => entrar(dados));
      }}
    >
      <label style={{ marginTop: 0 }}>
        Seu celular (com DDD)
        <Campo name="telefone" mascara="celular" onValor={setTelefone} required autoFocus />
      </label>

      {primeiraVez && (
        <>
          <p className="aviso">É sua primeira vez por aqui. Como podemos te chamar?</p>
          <label>
            Seu nome
            <Campo name="nome" mascara="nome" autoComplete="name" required autoFocus />
          </label>
        </>
      )}

      {estado.erro && <p className="aviso erro" role="alert">{estado.erro}</p>}
      <button className="botao primario cheio" disabled={entrando}>
        {primeiraVez ? "Concluir cadastro" : "Entrar"}
      </button>
    </form>
  );
}
