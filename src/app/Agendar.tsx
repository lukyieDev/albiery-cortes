"use client";

import { useState, type ReactNode } from "react";
import { ActionForm } from "@/components/ActionForm";
import { Icone } from "@/components/Icones";
import type { DiaDisponivel, Servico } from "@/lib/agenda";
import { dinheiro } from "@/lib/formato";
import { DIAS_SEMANA, dataLonga, diaSemana, hora } from "@/lib/tempo";
import { agendar } from "./actions";

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

function Passo({ numero, children }: { numero: number; children: ReactNode }) {
  return (
    <h2 className="passo">
      <span>{numero}</span>
      {children}
    </h2>
  );
}

export function Agendar({ servicos, dias }: { servicos: Servico[]; dias: DiaDisponivel[] }) {
  const [servicoId, setServicoId] = useState<number>();
  const [data, setData] = useState<string>();
  const [inicio, setInicio] = useState<number>();

  const servico = servicos.find((s) => s.id === servicoId);
  const dia = dias.find((d) => d.data === data);
  const horarioLivre = dia?.horarios.some((h) => h.inicio === inicio && h.livre);

  return (
    <>
      <Passo numero={1}>Escolha o serviço</Passo>
      <div className="opcoes">
        {servicos.map((s) => (
          <button
            key={s.id}
            type="button"
            className="opcao servico"
            aria-pressed={s.id === servicoId}
            onClick={() => setServicoId(s.id)}
          >
            <span className="marcador">
              <Icone nome="certo" tamanho={15} />
            </span>
            <span className="texto">
              <span className="nome">{s.nome}</span>
              {s.descricao && <span className="descricao">{s.descricao}</span>}
            </span>
            <span className="preco">{dinheiro(s.preco)}</span>
          </button>
        ))}
      </div>

      {servico && (
        <>
          <Passo numero={2}>Escolha o dia</Passo>
          {dias.length === 0 && <p className="vazio">Sem datas disponíveis no momento.</p>}
          <div className="grade">
            {dias.map((d) => {
              const lotado = d.horarios.every((h) => !h.livre);
              return (
                <button
                  key={d.data}
                  type="button"
                  className="opcao dia"
                  disabled={lotado}
                  aria-pressed={d.data === data}
                  onClick={() => {
                    setData(d.data);
                    setInicio(undefined);
                  }}
                >
                  <small>{DIAS_SEMANA[diaSemana(d.data)].slice(0, 3)}</small>
                  <strong>{d.data.slice(8, 10)}</strong>
                  <small>{MESES[Number(d.data.slice(5, 7)) - 1]}</small>
                </button>
              );
            })}
          </div>
        </>
      )}

      {servico && dia && (
        <>
          <Passo numero={3}>Escolha o horário</Passo>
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
          <Passo numero={4}>Confira e reserve</Passo>
          <ActionForm acao={agendar}>
            <input type="hidden" name="servico" value={servico.id} />
            <input type="hidden" name="data" value={dia.data} />
            <input type="hidden" name="inicio" value={inicio} />
            <dl className="resumo">
              <div>
                <dt>Serviço</dt>
                <dd>{servico.nome}</dd>
              </div>
              <div>
                <dt>Quando</dt>
                <dd>
                  {dataLonga(dia.data)} às {hora(inicio)}
                </dd>
              </div>
              <div>
                <dt>Total</dt>
                <dd className="total">{dinheiro(servico.preco)}</dd>
              </div>
            </dl>
            <button className="botao primario cheio">Reservar e pagar com Pix</button>
          </ActionForm>
        </>
      )}
    </>
  );
}
