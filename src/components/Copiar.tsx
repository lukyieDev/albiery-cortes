"use client";

import { useState } from "react";

export function Copiar({ texto, rotulo }: { texto: string; rotulo: string }) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 3000);
    } catch {
      window.prompt("Copie o código abaixo:", texto);
    }
  }

  return (
    <button type="button" className="botao primario cheio" onClick={copiar}>
      {copiado ? "Copiado ✓" : rotulo}
    </button>
  );
}
