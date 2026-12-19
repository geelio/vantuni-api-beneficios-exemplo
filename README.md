# Exemplo: API de Benefícios da Vantuni em Next.js

Projeto mínimo (App Router) com o que toda integração precisa:

- `lib/vantuni.ts`: cliente **só de servidor**. Lê a chave de `VANTUNI_PARTNER_KEY`, gera o `subject` por HMAC e devolve erros com `Retry-After`.
- `app/api/beneficios/route.ts`: o backend do app (proxy). O navegador chama `/api/beneficios`; a chave nunca sai do servidor.
- `app/api/beneficios/categorias/route.ts`: categorias e momentos para o menu.
- `app/api/beneficios/uso/route.ts`: consumo da conta, protegido para administradores (troque `isAdmin`).
- `components/benefit-search.tsx`: busca no catálogo inteiro com espera de 300 ms, cancelamento e "carregar mais" pelo cursor.
- `components/benefit-card.tsx`: cartão com o selo do parceiro direto, o cupom e o link assinado exatamente como veio.
- `app/beneficios/page.tsx`: a página com os momentos e a busca.

## Skill para agentes de IA

A pasta `skills/vantuni-api-beneficios/` é uma Agent Skill (padrão aberto `SKILL.md`) com as regras, o contrato resumido, os passos e o checklist da integração. Para o seu agente (Claude Code, Codex, Cursor, GitHub Copilot, Gemini CLI e outros) integrar a Vantuni no seu app, rode na pasta do seu projeto:

```bash
npx skills add geelio/vantuni-api-beneficios-exemplo
```

Depois peça ao agente: "Integre os benefícios da Vantuni no meu app usando a skill vantuni-api-beneficios." A chave fica em `VANTUNI_PARTNER_KEY` no servidor; nunca no chat.

## Rodar

```bash
cp .env.example .env.local   # preencha VANTUNI_PARTNER_KEY e VANTUNI_SUBJECT_SECRET
npm install
npm run dev                  # abra http://localhost:3000/beneficios
```

Use uma chave de teste enquanto desenvolve. As chamadas contam na franquia e nos limites da conta como qualquer outra.

## Antes de publicar

1. Troque `currentUserId()` em `app/api/beneficios/route.ts` pelo id do usuário da sua autenticação. Sem ele, o `subject` não vai e os cliques não contam como usuários ativos.
2. Troque `isAdmin()` em `app/api/beneficios/uso/route.ts` pela sua checagem de administrador.
3. Confirme que nenhum arquivo do navegador importa `lib/vantuni.ts` (o `import "server-only"` quebra o build se isso acontecer).

## Referências

- Repositório público deste exemplo: https://github.com/geelio/vantuni-api-beneficios-exemplo

- Especificação OpenAPI 3.1: https://app.vantuni.com.br/api/v1/partner/openapi.json
- Guia para agentes de IA: https://app.vantuni.com.br/api-beneficios/llms.txt (completo: `llms-full.txt`)
