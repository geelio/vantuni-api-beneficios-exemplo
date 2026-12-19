# API de Benefícios da Vantuni: exemplo em Next.js

[Português](#português) · [English](#english)

## Português

### Para que serve

Mostre +1.600 ofertas e cupons online de marcas dentro do seu app, com a sua marca: app de academia, RH, associação, sindicato, fintech, delivery, mobilidade ou saúde. O seu servidor chama a API REST com a chave; o app (web, React Native ou Flutter) chama só o seu servidor. Teste de 7 dias, sem cartão: [criar chave de teste](https://app.vantuni.com.br/api-parceiros/testar). Não é cartão, saldo, vale nem rede presencial.

Casos por tipo de app: [academias](https://vantuni.com.br/api-de-beneficios-para-academias) · [RH](https://vantuni.com.br/api-de-beneficios-para-rh) · [associações](https://vantuni.com.br/api-de-beneficios-para-associacoes) · [sindicatos](https://vantuni.com.br/api-de-beneficios-para-sindicatos) · [fintechs](https://vantuni.com.br/api-de-beneficios-para-fintechs) · [delivery](https://vantuni.com.br/api-de-beneficios-para-apps-de-delivery) · [mobilidade](https://vantuni.com.br/api-de-beneficios-para-apps-de-mobilidade) · [saúde](https://vantuni.com.br/api-de-beneficios-para-apps-de-saude)

### Servidor MCP

Sem chave, para conhecer a API e gerar código com o seu agente:

```bash
claude mcp add --transport http vantuni-dev https://app.vantuni.com.br/api/v1/partner/mcp/dev
```

### O que tem aqui

Projeto mínimo (Next.js App Router) que integra a [API de Benefícios da Vantuni](https://vantuni.com.br/api) num app: catálogo de ofertas com busca, momentos, cartão com selo e links assinados.

- `lib/vantuni.ts`: cliente **só de servidor**. Lê a chave de `VANTUNI_PARTNER_KEY`, gera o `subject` por HMAC e devolve erros com `Retry-After`.
- `app/api/beneficios/route.ts`: o backend do app (proxy). O navegador chama `/api/beneficios`; a chave nunca sai do servidor.
- `app/api/beneficios/categorias/route.ts`: categorias e momentos para o menu.
- `app/api/beneficios/uso/route.ts`: consumo da conta, só para administradores (troque `isAdmin`).
- `components/benefit-search.tsx`: busca no catálogo inteiro com espera de 300 ms, cancelamento e "carregar mais" pelo cursor.
- `components/benefit-card.tsx`: cartão com o selo do parceiro direto, o cupom e o link assinado exatamente como veio.
- `app/beneficios/page.tsx`: a página com os momentos e a busca.

### Rodar

```bash
cp .env.example .env.local   # preencha VANTUNI_PARTNER_KEY e VANTUNI_SUBJECT_SECRET
npm install
npm run dev                  # abra http://localhost:3000/beneficios
```

Gere a chave no painel do cliente da API (menu Chaves). Use uma chave de teste enquanto desenvolve: as chamadas contam na franquia e nos limites da conta como qualquer outra.

### Antes de publicar

1. Troque `currentUserId()` em `app/api/beneficios/route.ts` pelo id do usuário da sua autenticação. Sem ele, o `subject` não vai e os cliques não contam como usuários ativos.
2. Troque `isAdmin()` em `app/api/beneficios/uso/route.ts` pela sua checagem de administrador.
3. Nunca coloque a chave no código, no repositório ou no navegador.

### Com um agente de IA (skill)

A pasta `skills/vantuni-api-beneficios/` é uma [Agent Skill](https://agentskills.io) (padrão aberto `SKILL.md`) com as regras, o contrato resumido, os passos e o checklist da integração. Na pasta do seu projeto, rode:

```bash
npx skills add geelio/vantuni-api-beneficios-exemplo
```

Funciona no Claude Code, Codex, Cursor, GitHub Copilot, Gemini CLI e outros. Depois peça ao agente: "Integre os benefícios da Vantuni no meu app usando a skill vantuni-api-beneficios." A chave fica em `VANTUNI_PARTNER_KEY` no servidor, nunca no chat.

Em Lovable, Bolt ou v0, use o prompt pronto do painel do cliente (Integrar com IA). Guias para agentes: [llms.txt](https://app.vantuni.com.br/api-beneficios/llms.txt) e [especificação OpenAPI](https://app.vantuni.com.br/api/v1/partner/openapi.json).

## English

**What it is for.** Show +1,600 online offers and coupons from brands inside your own app, under your brand: gym, HR, association, union, fintech, delivery, mobility or health apps in Brazil and Latin America. Your server calls the REST API with the key; the app (web, React Native or Flutter) only calls your server. 7-day trial, no credit card: [get a test key](https://app.vantuni.com.br/api-parceiros/testar). It is not a card, a balance, a voucher or an in-store network.

**Remote MCP server** (no key needed to explore): `claude mcp add --transport http vantuni-dev https://app.vantuni.com.br/api/v1/partner/mcp/dev`


Minimal Next.js (App Router) project that integrates the [Vantuni Benefits API](https://vantuni.com.br/api) into an app: an offer catalogue with search, moments, cards with the partner seal, and signed links.

- `lib/vantuni.ts`: **server-only** client. Reads the key from `VANTUNI_PARTNER_KEY`, derives the `subject` with HMAC and surfaces `Retry-After` on errors.
- `app/api/beneficios/route.ts`: the app backend (proxy). The browser calls `/api/beneficios`; the key never leaves the server.
- `components/benefit-search.tsx`: full-catalogue search with a 300 ms debounce, cancellation and cursor pagination.
- `components/benefit-card.tsx`: offer card with the direct-partner seal, coupon and the signed `url` exactly as returned.

Run it with `cp .env.example .env.local`, `npm install` and `npm run dev`, then open `http://localhost:3000/beneficios`. Use a test key while developing; calls count toward the account quota and limits like any other.

AI agents: this repository ships an [Agent Skill](https://agentskills.io) in `skills/vantuni-api-beneficios/`. Install it in your project with `npx skills add geelio/vantuni-api-beneficios-exemplo` (Claude Code, Codex, Cursor, GitHub Copilot, Gemini CLI and others), then ask your agent to integrate Vantuni benefits using the `vantuni-api-beneficios` skill.

Key rules: keep the key on the server only, use an HMAC `subject` (never personal data), hand over the signed `url` unchanged, search with `q` against the API (not only the loaded page) and honour `429` + `Retry-After`. Full guide for AI agents: [llms.txt](https://app.vantuni.com.br/api-beneficios/llms.txt) · [OpenAPI](https://app.vantuni.com.br/api/v1/partner/openapi.json).

## Licença / License

MIT
