import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { AutoAtualizar, Prazo } from "@/components/Atualizacao";
import { Copiar } from "@/components/Copiar";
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

  const mensagem = `Olá! Sou ${cliente_nome}. Segue o comprovante do Pix de ${dinheiro(preco)}: ${servico_nome} em ${diaMes(data)} às ${hora(inicio)}.`;
  const pix =
    noPrazo && preco > 0
      ? gerarPix({ chave: config.pix_chave, nome: config.pix_nome, cidade: config.pix_cidade, centavos: preco })
      : null;
  const qr = pix ? await QRCode.toDataURL(pix, { width: 480, margin: 1 }) : null;
  const temGratis = noPrazo && Boolean((await clientePorTelefone(agendamento.telefone))?.gratis);

  return (
    <>
      <header className="topo">
        <div>
          <Link href="/" className="marca">{config.nome_barbearia}</Link>
        </div>
      </header>
      <main>
        {status === "pendente" && <AutoAtualizar />}

        {noPrazo && (
          <>
            <h1>Falta o pagamento</h1>
            <p>
              Reservamos o horário para você por <Prazo ate={expira_em} />.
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
        {status === "agendado" && <h1>Horário confirmado ✓</h1>}
        {status === "finalizado" && <h1>Atendimento finalizado</h1>}
        {status === "cancelado" && <h1>Agendamento cancelado</h1>}
        {status === "expirado" && <h1>Reserva expirada</h1>}

        <div className="cartao">
          <h3>{servico_nome}</h3>
          <p>
            {dataLonga(data)} às <strong>{hora(inicio)}</strong>
          </p>
          <p>{agendamento.gratis ? "Corte grátis do cartão fidelidade 🎁" : dinheiro(preco)}</p>
        </div>

        {temGratis && (
          <p className="aviso ok">
            🎁 Você tem um corte grátis! Não pague: mande uma mensagem no WhatsApp pedindo para usar o benefício.
          </p>
        )}

        {pix && qr && (
          <>
            <h2>1. Pague {dinheiro(preco)} por Pix</h2>
            <img className="qr" src={qr} alt="QR Code do Pix" width={240} height={240} />
            <p className="suave">No celular? Copie o código e cole no app do seu banco, em Pix Copia e Cola.</p>
            <Copiar texto={pix} rotulo="Copiar código Pix" />
            <p className="suave">
              Recebedor: <strong>{config.pix_nome}</strong>
            </p>
          </>
        )}

        {status === "pendente" && (
          <>
            <h2>{pix ? "2. " : ""}Envie o comprovante</h2>
            <a className="botao primario cheio" href={linkWhatsApp(config.whatsapp, mensagem)} target="_blank" rel="noopener noreferrer">
              Enviar comprovante no WhatsApp
            </a>
            <p className="suave">
              O horário só fica marcado depois que a barbearia conferir o pagamento. Guarde o link desta página para
              acompanhar.
            </p>
          </>
        )}

        {status !== "pendente" && (
          <Link className="botao cheio" href="/">Fazer outro agendamento</Link>
        )}
        {vencido && <Link className="botao cheio" href="/">Fazer novo agendamento</Link>}
      </main>
    </>
  );
}
