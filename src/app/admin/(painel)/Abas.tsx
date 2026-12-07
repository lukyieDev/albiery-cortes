"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ABAS = [
  ["/admin", "Pendentes"],
  ["/admin/agenda", "Agenda"],
  ["/admin/finalizados", "Finalizados"],
  ["/admin/fidelidade", "Fidelidade"],
  ["/admin/servicos", "Serviços"],
  ["/admin/horarios", "Horários"],
  ["/admin/ajustes", "Ajustes"],
];

export function Abas({ pendentes }: { pendentes: number }) {
  const atual = usePathname();
  return (
    <nav className="abas">
      {ABAS.map(([href, nome]) => (
        <Link key={href} href={href} aria-current={atual === href ? "page" : undefined}>
          {nome}
          {href === "/admin" && pendentes > 0 && ` (${pendentes})`}
        </Link>
      ))}
    </nav>
  );
}
