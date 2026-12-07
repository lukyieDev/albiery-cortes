import QRCode from "qrcode";
import { ActionForm } from "@/components/ActionForm";
import { Copiar } from "@/components/Copiar";
import { exigirAdmin } from "@/lib/auth";
import { lerConfig, pixConfigurado } from "@/lib/config";
import { telefone } from "@/lib/formato";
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
        <label>Nome da barbearia<input name="nome_barbearia" defaultValue={config.nome_barbearia} maxLength={40} required /></label>
        <label>
          WhatsApp que recebe os comprovantes
          <input name="whatsapp" type="tel" defaultValue={telefone(config.whatsapp)} placeholder="(11) 91234-5678" required />
        </label>

        <h2>Pix</h2>
        <label>
          Tipo da chave
          <select name="pix_tipo" defaultValue={config.pix_tipo}>
            <option value="celular">Celular</option>
            <option value="cpf">CPF</option>
            <option value="cnpj">CNPJ</option>
            <option value="email">E-mail</option>
            <option value="aleatoria">Chave aleatória</option>
          </select>
        </label>
        <label>Chave Pix<input name="pix_chave" defaultValue={config.pix_chave} required /></label>
        <p className="suave">A chave fica visível para quem agenda. Se não quiser expor CPF ou celular, use uma chave aleatória.</p>
        <label>Nome do recebedor (como está no banco)<input name="pix_nome" defaultValue={config.pix_nome} maxLength={25} required /></label>
        <label>Cidade<input name="pix_cidade" defaultValue={config.pix_cidade} maxLength={15} required /></label>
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
