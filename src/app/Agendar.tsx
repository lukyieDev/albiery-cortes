"use client";

import { useState } from "react";
import { ActionForm } from "@/components/ActionForm";
import type { DiaDisponivel, Servico } from "@/lib/agenda";
import { dinheiro } from "@/lib/formato";
import { DIAS_SEMANA, dataLonga, diaMes, diaSemana, hora } from "@/lib/tempo";
import { agendar } from "./actions";

export function Agendar({ servicos, dias }: { servicos: Servico[]; dias: DiaDisponivel[] }) {
  const [servicoId, setServicoId] = useState<number>();
  const [data, setData] = useState<string>();
  const [inicio, setInicio] = useState<number>();
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");

  const servico = servicos.find((s) => s.id === servicoId);
  const dia = dias.find((d) => d.data === data);
  const horarioLivre = dia?.horarios.some((h) => h.inicio === inicio && h.livre);

  return (
    <>
      <h2>1. Escolha o serviço</h2>
      <div className="opcoes">
        {servicos.map((s) => (
          <button
            key={s.id}
            type="button"
            className="opcao servico"
            aria-pressed={s.id === servicoId}
            onClick={() => setServicoId(s.id)}
          >
            <span className="linha">
              <strong>{s.nome}</strong>
              <strong>{dinheiro(s.preco)}</strong>
            </span>
            {s.descricao && <small>{s.descricao}</small>}
          </button>
        ))}
      </div>

      {servico && (
        <>
          <h2>2. Escolha o dia</h2>
          {dias.length === 0 && <p className="vazio">Sem datas disponíveis no momento.</p>}
          <div className="grade">
            {dias.map((d) => {
              const lotado = d.horarios.every((h) => !h.livre);
              return (
                <button
                  key={d.data}
                  type="button"
                  className="opcao"
                  disabled={lotado}
                  aria-pressed={d.data === data}
                  onClick={() => {
                    setData(d.data);
                    setInicio(undefined);
                  }}
                >
                  <strong>{diaMes(d.data)}</strong>
                  <small>{DIAS_SEMANA[diaSemana(d.data)].slice(0, 3)}</small>
                </button>
              );
            })}
          </div>
        </>
      )}

      {servico && dia && (
        <>
          <h2>3. Escolha o horário</h2>
          <div className="grade">
            {dia.horarios.map((h) => (
              <button
                key={h.inicio}
                type="button"
                className="opcao"
                disabled={!h.livre}
                aria-pressed={h.inicio === inicio}
                onClick={() => setInicio(h.inicio)}
              >
                {hora(h.inicio)}
              </button>
            ))}
          </div>
        </>
      )}

      {servico && dia && inicio !== undefined && horarioLivre && (
        <>
          <h2>4. Seus dados</h2>
          <ActionForm acao={agendar}>
            <input type="hidden" name="servico" value={servico.id} />
            <input type="hidden" name="data" value={dia.data} />
            <input type="hidden" name="inicio" value={inicio} />
            <label>
              Nome
              <input name="nome" value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" required maxLength={60} />
            </label>
            <label>
              WhatsApp (com DDD)
              <input name="telefone" value={telefone} onChange={(e) => setTelefone(e.target.value)} type="tel" autoComplete="tel" placeholder="(11) 91234-5678" required />
            </label>
            <p className="aviso">
              <strong>{servico.nome}</strong> · {dataLonga(dia.data)} às {hora(inicio)} · <strong>{dinheiro(servico.preco)}</strong>
            </p>
            <button className="botao primario cheio">Reservar e pagar com Pix</button>
          </ActionForm>
        </>
      )}
    </>
  );
}
