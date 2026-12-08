import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { AutoAtualizar, Prazo } from "@/components/Atualizacao";
import { Copiar } from "@/components/Copiar";
import { Icone } from "@/components/Icones";
import { Vitrine } from "@/components/Vitrine";
import { atualizarStatus, porToken } from "@/lib/agenda";
import { lerConfig } from "@/lib/config";
import { clientePorTelefone } from "@/lib/fidelidade";
import { dinheiro, linkWhatsApp } from "@/lib/formato";
import { gerarPix } from "@/lib/pix";
import { dataLonga, diaMes, hora } from "@/lib/tempo";

export const metadata: Metadata = { title: "Seu agendamento", robots: { index: false } };

export default async function Pagamento({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  await atualizarStatus();
  const agendamento = await porToken(token);
  if (!agendamento) notFound();
  const config = await lerConfig();

  const { status, servico_nome, data, inicio, preco, cliente_nome, expira_em } = agendamento;
  const noPrazo = status === "pendente" && expira_em > Date.now();
  const vencido = status === "pendente" && !noPrazo;
  const confirmado = status === "agendado" || status === "finalizado";

  const mensagem = `Olá! Sou ${cliente_nome}. Segue o comprovante do Pix de ${dinheiro(preco)}: ${servico_nome} em ${diaMes(data)} às ${hora(inicio)}.`;
  const pix =
    noPrazo && preco > 0
      ? gerarPix({ chave: config.pix_chave, nome: config.pix_nome, cidade: config.pix_cidade, centavos: preco })
      : null;
  const qr = pix ? await QRCode.toDataURL(pix, { width: 460, margin: 1 }) : null;
  const temGratis = noPrazo && Boolean((await clientePorTelefone(agendamento.telefone))?.gratis);

  return (
    <>
      <Vitrine nome={config.nome_barbearia} atual="nenhum" />
      <main>
        {status === "pendente" && <AutoAtualizar />}

        <div className="centro">
          {status !== "pendente" && (
            <span className={confirmado ? "selo" : "selo apagado"}>
              <Icone nome={confirmado ? "certo" : "errado"} tamanho={30} />
            </span>
          )}
          {noPrazo && (
            <>
              <h1>Falta o pagamento</h1>
              <p className="suave">Seu horário está reservado por</p>
              <p className="cronometro">
                <Icone nome="relogio" tamanho={18} />
                <Prazo ate={expira_em} />
              </p>
            </>
          )}
          {vencido && (
            <>
              <h1>O prazo da reserva acabou</h1>
              <p>
                Se você <strong>já pagou</strong>, envie o comprovante pelo botão abaixo. Se não pagou, não pague agora:
                faça um novo agendamento.
              </p>
            </>
          )}
          {status === "agendado" && <h1>Horário confirmado</h1>}
          {status === "finalizado" && <h1>Atendimento finalizado</h1>}
          {status === "cancelado" && <h1>Agendamento cancelado</h1>}
          {status === "expirado" && <h1>Reserva expirada</h1>}
        </div>

        <dl className="resumo">
          <div>
            <dt>Serviço</dt>
            <dd>{servico_nome}</dd>
          </div>
          <div>
            <dt>Quando</dt>
            <dd>
              {dataLonga(data)} às {hora(inicio)}
            </dd>
          </div>
          <div>
            <dt>Total</dt>
            <dd className="total">{agendamento.gratis ? "Corte grátis" : dinheiro(preco)}</dd>
          </div>
        </dl>

        {temGratis && (
          <p className="aviso ok">
            <Icone nome="presente" /> Você tem um corte grátis! Não pague: mande uma mensagem no WhatsApp pedindo para
            usar o benefício.
          </p>
        )}

        {pix && qr && (
          <>
            <h2 className="passo">
              <span>1</span>Pague com Pix
            </h2>
            <div className="cartao moldura">
              <img className="qr" src={qr} alt="QR Code do Pix" width={230} height={230} />
              <p className="suave">
                Recebedor: <strong>{config.pix_nome}</strong>
              </p>
              <Copiar texto={pix} rotulo="Copiar código Pix" />
              <p className="suave">No celular? Copie o código e cole no app do seu banco, em Pix Copia e Cola.</p>
            </div>
          </>
        )}

        {status === "pendente" && (
          <>
            <h2 className="passo">
              {pix && <span>2</span>}Envie o comprovante
            </h2>
            <a className="botao primario cheio" href={linkWhatsApp(config.whatsapp, mensagem)} target="_blank" rel="noopener noreferrer">
              <Icone nome="mensagem" /> Enviar comprovante no WhatsApp
            </a>
            <p className="suave centro">
              O horário só fica marcado depois que a barbearia conferir o pagamento. Guarde o link desta página para
              acompanhar.
            </p>
          </>
        )}

        {(status !== "pendente" || vencido) && (
          <Link className="botao cheio" href="/">Fazer novo agendamento</Link>
        )}
      </main>
    </>
  );
}
