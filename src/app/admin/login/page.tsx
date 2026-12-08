import { redirect } from "next/navigation";
import { ActionForm } from "@/components/ActionForm";
import { Vitrine } from "@/components/Vitrine";
import { ehAdmin } from "@/lib/auth";
import { lerConfig } from "@/lib/config";
import { entrar } from "../actions";

export default async function Login() {
  if (await ehAdmin()) redirect("/admin");
  const config = await lerConfig();
  return (
    <>
      <Vitrine nome={config.nome_barbearia} />
      <main style={{ maxWidth: 420 }}>
        <h1 className="centro" style={{ marginBottom: 20 }}>Painel do barbeiro</h1>
        <div className="cartao">
          <ActionForm acao={entrar}>
            <label style={{ marginTop: 0 }}>
              Senha
              <input name="senha" type="password" autoComplete="current-password" maxLength={100} required />
            </label>
            <button className="botao primario cheio">Entrar</button>
          </ActionForm>
        </div>
      </main>
    </>
  );
}
