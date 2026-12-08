"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icone, type NomeIcone } from "@/components/Icones";

const ABAS: [string, string, NomeIcone][] = [
  ["/admin", "Pendentes", "mensagem"],
  ["/admin/agenda", "Agenda", "agenda"],
  ["/admin/finalizados", "Finalizados", "certo"],
  ["/admin/fidelidade", "Fidelidade", "presente"],
  ["/admin/servicos", "Serviços", "tesoura"],
  ["/admin/horarios", "Horários", "relogio"],
  ["/admin/ajustes", "Ajustes", "ajustes"],
];

export function Abas({ pendentes }: { pendentes: number }) {
  const atual = usePathname();
  return (
    <nav className="abas">
      {ABAS.map(([href, nome, icone]) => (
        <Link key={href} href={href} aria-current={atual === href ? "page" : undefined}>
          <Icone nome={icone} />
          {nome}
          {href === "/admin" && pendentes > 0 && <span className="contador">{pendentes}</span>}
        </Link>
      ))}
    </nav>
  );
}
