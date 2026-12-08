"use client";

import { useState } from "react";
import type { TipoChave } from "@/lib/pix";
import { Campo } from "./Campo";

/** O formato aceito na chave muda conforme o tipo escolhido. */
export function ChavePix({ tipo: inicial, chave }: { tipo: TipoChave; chave: string }) {
  const [tipo, setTipo] = useState<TipoChave>(inicial);

  return (
    <>
      <label>
        Tipo da chave
        <select name="pix_tipo" value={tipo} onChange={(e) => setTipo(e.target.value as TipoChave)}>
          <option value="celular">Celular</option>
          <option value="cpf">CPF</option>
          <option value="cnpj">CNPJ</option>
          <option value="email">E-mail</option>
          <option value="aleatoria">Chave aleatória</option>
        </select>
      </label>
      <label>
        Chave Pix
        {/* key: trocar o tipo recria o campo, sem sobrar o texto do tipo anterior */}
        <Campo key={tipo} name="pix_chave" mascara={tipo} defaultValue={tipo === inicial ? chave : ""} required />
      </label>
    </>
  );
}
