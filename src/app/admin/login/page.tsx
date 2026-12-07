import { redirect } from "next/navigation";
import { ActionForm } from "@/components/ActionForm";
import { ehAdmin } from "@/lib/auth";
import { entrar } from "../actions";

export default async function Login() {
  if (await ehAdmin()) redirect("/admin");
  return (
    <main>
      <h1>Painel do barbeiro</h1>
      <ActionForm acao={entrar}>
        <label>
          Senha
          <input name="senha" type="password" autoComplete="current-password" required />
        </label>
        <button className="botao primario cheio">Entrar</button>
      </ActionForm>
    </main>
  );
}
