"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/** Recarrega os dados da página de tempos em tempos, sem recarregar a tela. */
export function AutoAtualizar({ segundos = 20 }: { segundos?: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, segundos * 1000);
    return () => clearInterval(id);
  }, [router, segundos]);
  return null;
}

/** Contagem regressiva da reserva. */
export function Prazo({ ate }: { ate: number }) {
  const router = useRouter();
  const [resta, setResta] = useState<number | null>(null);

  useEffect(() => {
    const calcular = () => {
      const ms = Math.max(0, ate - Date.now());
      setResta(ms);
      if (ms === 0) {
        clearInterval(id);
        router.refresh();
      }
    };
    const id = setInterval(calcular, 1000);
    calcular();
    return () => clearInterval(id);
  }, [ate, router]);

  if (resta === null) return <strong>--:--</strong>;
  const total = Math.ceil(resta / 1000);
  return (
    <strong>
      {String(Math.floor(total / 60)).padStart(2, "0")}:{String(total % 60).padStart(2, "0")}
    </strong>
  );
}
