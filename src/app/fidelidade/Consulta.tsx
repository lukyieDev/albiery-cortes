"use client";

import { startTransition, useActionState, useState } from "react";
import { Carimbos } from "@/components/Cartao";
import { consultarCartao } from "../actions";

export function Consulta() {
  const [telefone, setTelefone] = useState("");
  const [estado, consultar, consultando] = useActionState(consultarCartao, {});
  const { cartao, erro } = estado;

  return (
    <>
      <form
        method="post"
        onSubmit={(e) => {
          e.preventDefault();
          const dados = new FormData(e.currentTarget);
          startTransition(() => consultar(dados));
        }}
      >
        <label>
          Seu WhatsApp (com DDD)
          <input name="telefone" type="tel" value={telefone} onChange={(e) => setTelefone(e.target.value)} placeholder="(11) 91234-5678" required />
        </label>
        <button className="botao primario cheio" disabled={consultando}>Ver meu cartão</button>
      </form>

      {erro && <p className="aviso erro" role="alert">{erro}</p>}
      {cartao && (
        <div className="cartao" style={{ marginTop: 20 }}>
          <h3>Olá, {cartao.nome}!</h3>
          <Carimbos marcados={cartao.carimbos} total={10} />
          <p>Faltam {10 - cartao.carimbos} cortes para ganhar um grátis.</p>
          {cartao.gratis > 0 && (
            <p className="aviso ok">🎁 Você tem {cartao.gratis} corte(s) grátis para usar!</p>
          )}
        </div>
      )}
    </>
  );
}
