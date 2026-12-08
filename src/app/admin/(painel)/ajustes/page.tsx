import QRCode from "qrcode";
import { ActionForm } from "@/components/ActionForm";
import { Campo } from "@/components/Campo";
import { ChavePix } from "@/components/ChavePix";
import { Copiar } from "@/components/Copiar";
import { exigirAdmin } from "@/lib/auth";
import { lerConfig, pixConfigurado } from "@/lib/config";
import { gerarPix } from "@/lib/pix";
import { salvarAjustes } from "../../actions";

export default async function Ajustes() {
  await exigirAdmin();
  const config = await lerConfig();
  const teste = pixConfigurado(config)
    ? gerarPix({ chave: config.pix_chave, nome: config.pix_nome, cidade: config.pix_cidade, centavos: 100 })
    : null;
  const qr = teste ? await QRCode.toDataURL(teste, { width: 480, margin: 1 }) : null;

  return (
    <>
      <h1>Ajustes</h1>
      <ActionForm acao={salvarAjustes}>
        <label>Nome da barbearia<Campo name="nome_barbearia" mascara="texto" defaultValue={config.nome_barbearia} maxLength={40} required /></label>
        <label>
          WhatsApp que recebe os comprovantes
          <Campo name="whatsapp" mascara="telefone" defaultValue={config.whatsapp} required />
        </label>

        <h2>Pix</h2>
        <ChavePix tipo={config.pix_tipo} chave={config.pix_chave} />
        <p className="suave">A chave fica visível para quem agenda. Se não quiser expor CPF ou celular, use uma chave aleatória.</p>
        <label>Nome do recebedor (como está no banco)<Campo name="pix_nome" mascara="texto" defaultValue={config.pix_nome} maxLength={25} required /></label>
        <label>Cidade<Campo name="pix_cidade" mascara="nome" defaultValue={config.pix_cidade} maxLength={15} required /></label>
        <button className="botao primario cheio">Salvar ajustes</button>
      </ActionForm>

      {teste && qr && (
        <>
          <h2>Teste o seu Pix</h2>
          <p className="aviso">
            Antes de divulgar, leia este QR Code de R$ 1,00 no app do banco e confira se aparece <strong>o seu nome</strong>.
            Não precisa concluir o pagamento.
          </p>
          <img className="qr" src={qr} alt="QR Code de teste do Pix" width={240} height={240} />
          <Copiar texto={teste} rotulo="Copiar código de teste" />
        </>
      )}
    </>
  );
}
