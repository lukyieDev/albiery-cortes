import { ActionForm } from "@/components/ActionForm";
import { Campo } from "@/components/Campo";
import { Carimbos } from "@/components/Cartao";
import { exigirAdmin } from "@/lib/auth";
import { CORTES_PARA_GANHAR, listarClientes } from "@/lib/fidelidade";
import { telefone } from "@/lib/formato";
import { cadastrarCliente, mexerCartao } from "../../actions";

export default async function CartoesFidelidade({ searchParams }: { searchParams: Promise<{ busca?: string }> }) {
  await exigirAdmin();
  const { busca = "" } = await searchParams;
  const termo = busca.trim().toLowerCase();
  const digitos = termo.replace(/\D/g, "");
  const clientes = (await listarClientes()).filter(
    (c) => !termo || c.nome.toLowerCase().includes(termo) || (digitos && c.telefone.includes(digitos)),
  );

  return (
    <>
      <h1>Cartão fidelidade</h1>
      <p className="suave">Com {CORTES_PARA_GANHAR} cortes o cliente ganha 1 grátis e o cartão recomeça.</p>

      <details className="cartao">
        <summary>Cadastrar cliente</summary>
        <ActionForm acao={cadastrarCliente} limpar>
          <label>Nome<Campo name="nome" mascara="nome" required /></label>
          <label>WhatsApp (com DDD)<Campo name="telefone" mascara="celular" required /></label>
          <button className="botao primario cheio">Cadastrar</button>
        </ActionForm>
      </details>

      <form role="search">
        <label>
          Buscar por nome ou telefone
          <input name="busca" type="search" defaultValue={busca} maxLength={60} placeholder="Digite e aperte Enter" />
        </label>
      </form>

      <h2>{clientes.length} cliente(s)</h2>
      {clientes.length === 0 && <p className="vazio">Nenhum cliente encontrado.</p>}

      {clientes.map((c) => (
        <article key={c.id} className="cartao">
          <div className="linha">
            <div>
              <h3>{c.nome}</h3>
              <span className="suave">{telefone(c.telefone)} · {c.total} corte(s) no total</span>
            </div>
            {c.gratis > 0 && <span className="etiqueta ouro">{c.gratis} grátis</span>}
          </div>
          <Carimbos marcados={c.carimbos} total={CORTES_PARA_GANHAR} />
          <ActionForm acao={mexerCartao}>
            <input type="hidden" name="id" value={c.id} />
            <div className="acoes">
              <button className="botao primario" name="acao" value="carimbar">+ Marcar corte</button>
              {c.gratis > 0 && <button className="botao" name="acao" value="usar">Usar corte grátis</button>}
              {c.total > 0 && <button className="botao" name="acao" value="desfazer">Desfazer</button>}
            </div>
          </ActionForm>
          <ActionForm acao={mexerCartao} confirmar={`Remover o cartão de ${c.nome}? Os cortes marcados serão perdidos.`}>
            <input type="hidden" name="id" value={c.id} />
            <div className="acoes">
              <button className="botao pequeno perigo" name="acao" value="remover">Remover cliente</button>
            </div>
          </ActionForm>
        </article>
      ))}
    </>
  );
}
