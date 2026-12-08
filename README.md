# albiery-cortes

Sistema de barbearia para um amigo: agendamento com pagamento por Pix e cartão fidelidade.

Next.js + SQLite ([Turso](https://turso.tech) em produção, arquivo `local.db` no desenvolvimento).

## Como funciona

**Cliente** (`/`)
1. Entra com o número do celular. Na primeira vez informa o nome, e já ganha o cartão fidelidade.
2. Vê os horários marcados e escolhe serviço, dia e horário.
3. O horário fica reservado (30 minutos por padrão) enquanto paga o Pix pelo QR Code ou Copia e Cola.
4. Envia o comprovante pelo WhatsApp.

A entrada do cliente **não tem senha nem código de confirmação**: quem souber o número de outra pessoa vê o primeiro
nome, os horários e o cartão dela. Para fechar isso seria preciso enviar um código por SMS ou WhatsApp.

**Barbeiro** (`/admin`)
- **Pendentes:** confere o comprovante e confirma o pagamento (ou usa o corte grátis do cliente).
- **Agenda:** horários confirmados e encaixes manuais.
- **Finalizados:** o agendamento vai para cá sozinho quando o horário termina.
- **Fidelidade:** 10 cortes marcados dão 1 grátis e o cartão recomeça.
- **Serviços, Horários, Ajustes:** preços, dias e intervalo entre cortes, chave Pix e WhatsApp.

O pagamento **não é verificado automaticamente**: sempre confira no banco se o Pix caiu antes de confirmar.

## Rodar no computador

Precisa do Node 24.

```powershell
npm install
```

Copie `.env.example` para `.env.local` e preencha `ADMIN_PASSWORD` e `SESSION_SECRET`.

```powershell
npm run dev
```

Abra http://localhost:3000 (cliente) e http://localhost:3000/admin (barbeiro).

## Publicar na Vercel

> O plano gratuito (Hobby) da Vercel é [somente para uso não comercial](https://vercel.com/docs/limits/fair-use-guidelines).
> Para a barbearia usar de verdade, o correto é o plano Pro.

Só na primeira vez:

1. Em [vercel.com/new](https://vercel.com/new), importe o repositório `albiery-cortes` do GitHub.
2. Na aba **Storage** do projeto, adicione o [Turso Cloud](https://vercel.com/marketplace/tursocloud), crie o banco e conecte ao projeto.
   Isso cria `TURSO_DATABASE_URL` e `TURSO_AUTH_TOKEN`. Se puder escolher a região, use a mais próxima das funções da Vercel
   (por padrão, leste dos EUA).
3. Em **Settings → Environment Variables**, crie:
   - `ADMIN_PASSWORD`: a senha do barbeiro (use uma forte, diferente da de desenvolvimento);
   - `SESSION_SECRET`: um texto aleatório longo. Para gerar um:
     `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
4. Faça **Redeploy**. As tabelas do banco são criadas sozinhas no primeiro acesso.
5. Entre em `/admin`, cadastre o Pix e os serviços, ajuste os horários e **teste o QR Code** na tela de Ajustes.

## Pipeline

- Cada `push` em `master` publica em produção (integração Vercel + GitHub).
- Cada branch ou pull request ganha um endereço de teste (preview). Por padrão ele usa as mesmas variáveis marcadas para
  Preview: não conecte o banco de produção ao Preview se não quiser misturar dados de teste.
- O GitHub Actions (`.github/workflows/ci.yml`) roda testes, build e verificação de tipos. Faça o merge só com ele verde.

## Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm test` | Testes das regras (Pix, horários, formatos) |
| `npm run build` | Build de produção |
| `npm run typecheck` | Verificação de tipos |
