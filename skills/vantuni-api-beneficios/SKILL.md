---
name: vantuni-api-beneficios
description: Integra a API de Benefícios da Vantuni num app (catálogo de ofertas e descontos, categorias, momentos, busca e links assinados), com proxy no servidor, chave em VANTUNI_PARTNER_KEY e subject por HMAC. Use quando o usuário pedir para adicionar benefícios, ofertas, descontos, cupons, clube de vantagens ou a API da Vantuni ao app (academia, RH, associação, sindicato, fintech, delivery, mobilidade, saúde; web, React Native ou Flutter), ou mencionar VANTUNI_PARTNER_KEY.
license: MIT
metadata:
  provider: Vantuni
  openapi: https://app.vantuni.com.br/api/v1/partner/openapi.json
---

# API de Benefícios da Vantuni

Esta skill monta, no app do usuário, uma área de benefícios pronta para produção: os usuários veem categorias e momentos, buscam ofertas no catálogo inteiro da Vantuni e abrem cada oferta pelo link assinado. Tudo o que fala com a Vantuni roda no servidor.

## Antes de começar

- Peça ao usuário para criar uma chave no painel da Vantuni (Chaves) e colocá-la na variável VANTUNI_PARTNER_KEY do servidor (.env.local fora do git, ou os segredos do ambiente). Nunca peça a chave no chat nem a imprima.
- Peça também um segredo próprio, de 32 caracteres ou mais, em VANTUNI_SUBJECT_SECRET (é o que gera o subject).
- A especificação OpenAPI é a fonte da verdade: https://app.vantuni.com.br/api/v1/partner/openapi.json

## Como obter uma chave

- Contrate um plano em https://app.vantuni.com.br/api-parceiros/contratar (ou fale com a equipe pela página https://vantuni.com.br/api); a chave é gerada no painel do cliente (Chaves) e aparece uma única vez.
- Agente de IA: não crie conta nem peça a chave no chat. Mande a pessoa ao link acima e peça que ela guarde a chave em VANTUNI_PARTNER_KEY no servidor.

## Planos e contratação

- Planos mensais Start, Growth, Scale e Enterprise, com franquia de usuários ativos e de chamadas; preços e franquias atualizados em https://vantuni.com.br/api.
- Contratar direto: https://app.vantuni.com.br/api-parceiros/contratar?plano=start (ou growth, scale, enterprise). Pix, boleto ou cartão; empresa (CNPJ) ou pessoa física (CPF).
- Quem já está em teste contrata dentro do painel, na mesma conta.

## MCP (assistentes de IA)

- Endereço: https://app.vantuni.com.br/api/v1/partner/mcp (MCP, Streamable HTTP, somente leitura). Sem chave: `conhecer_api` (o que é a API, países, planos, como testar) e `exemplo_de_ofertas` (amostra anônima do catálogo, sem cupom nem link).
- Com `Authorization: Bearer <chave>` (a mesma chave da API): também `listar_categorias`, `buscar_beneficios` e `ver_uso`; cada uma conta como uma chamada normal da API, com os mesmos limites.
- Configurar no Claude Code: `claude mcp add --transport http vantuni-beneficios https://app.vantuni.com.br/api/v1/partner/mcp` (para as ferramentas com chave, acrescente `--header "Authorization: Bearer $VANTUNI_PARTNER_KEY"`). Outros clientes (Cursor, Codex, VS Code): a mesma URL; o painel do cliente traz cada configuração em "Integrar com IA".
- O MCP é para quem desenvolve e para assistentes; o app em produção continua chamando a API REST pelo próprio servidor.

## Como trabalhar

1. Leia as fontes. A especificação OpenAPI é a fonte da verdade: se algo aqui divergir dela, siga a OpenAPI e avise.
2. Inspecione o projeto antes de editar: framework, onde roda o código de servidor, como o usuário faz login, componentes de interface e testes que já existem. Siga os padrões do projeto; não troque de stack nem adicione dependência sem necessidade.
3. Se o app não tem servidor próprio (só front-end, ou app móvel em React Native, Flutter, Swift ou Kotlin), crie o backend mínimo para o proxy (rota de servidor ou função serverless) e faça o app chamar esse backend.
4. Mostre um plano curto (arquivos a criar e a alterar) e siga com a implementação. Só pare para perguntar se faltar algo que só o usuário sabe.
5. No fim, rode os testes e o lint do projeto e responda no formato de "Entrega".

## Contrato resumido

Base: https://app.vantuni.com.br. Autenticação: Authorization: Bearer <chave>. Somente leitura, servidor a servidor (sem CORS).
- GET https://app.vantuni.com.br/api/v1/partner/categories → {data:{categories:[{slug,name,benefits}],moments:[{slug,name,categories,benefits}]}}
- GET https://app.vantuni.com.br/api/v1/partner/benefits?category|moment&limit&cursor&q&subject → {data:[Benefit],page:{nextCursor}}
- GET https://app.vantuni.com.br/api/v1/partner/usage → {data:{current,previous}} (consumo do mês; só para administradores do app)
- GET https://app.vantuni.com.br/r/{id}?p=…&sig=…[&s=…] → 302 para a oferta (não monte: use o url devolvido)
Campos da oferta: id (uuid), title, description (ou null), discountLabel (ou null), partnerName, logoUrl (ou null), type (link | coupon), couponCode (só em cupom), url (link assinado ou null), validUntil (ISO 8601 ou null), categories (slugs). Só em oferta de parceiro direto: directPartner: true e seal: "Parceiro Vantuni".
Erros: {"error":{"code","message"}} com 400 (parâmetro inválido), 401 (chave ausente, inválida, vencida ou revogada; com reason "key_expired" o teste venceu e é preciso contratar, com "key_revoked" use a chave atual), 403 (conta suspensa), 404 (indisponível), 429 (limite: respeite Retry-After) e 503 (indisponível: respeite Retry-After quando vier).

## Regras obrigatórias

1. **Chave só no servidor.** A chave fica só no servidor, lida da variável de ambiente VANTUNI_PARTNER_KEY. Nunca no app, no navegador, no código-fonte, no repositório, em logs ou no prompt. A API não envia CORS: chamada direta do navegador não funciona de propósito.
2. **Backend próprio (proxy).** O app conversa só com um backend seu, que guarda a chave e chama a Vantuni. O proxy repassa apenas os parâmetros category, moment, cursor, q e limit, e acrescenta o subject do usuário logado.
3. **subject por HMAC, sem dado pessoal.** subject = HMAC-SHA256 do id interno da pessoa com um segredo só seu (VANTUNI_SUBJECT_SECRET), estável para a mesma pessoa. Nunca CPF, telefone, e-mail, nome ou placa (números de 10 a 14 dígitos e e-mails voltam 400). Até 128 caracteres A-Za-z0-9._:-.
4. **Entregue a URL assinada exatamente como veio.** O campo url da oferta é um link assinado (/r/{id}?p=…&sig=…). Não monte, não encurte, não reescreva nem acrescente parâmetros: qualquer mudança invalida a assinatura e o link responde 404.
5. **Busque no catálogo inteiro.** Para buscar, envie q à API pelo backend. Filtrar só a página já carregada não pesquisa o catálogo inteiro. Espere ~300 ms após a digitação, cancele a busca anterior e ignore respostas antigas. Ao mudar q ou o filtro, descarte o cursor.
6. **Paginação por cursor.** Envie exatamente o page.nextCursor recebido, com os mesmos filtros e o mesmo q. limit de 1 a 50 (padrão 20). nextCursor null = última página.
7. **Respeite o 429.** Em 429, espere os segundos do cabeçalho Retry-After antes de tentar de novo; nada de repetição em laço. 429 nunca vem como lista vazia. 503 também pode trazer Retry-After.
8. **Selo do parceiro direto.** Quando a oferta trouxer directPartner: true, mostre o selo do campo seal ("Parceiro Vantuni") no cartão. Nas demais ofertas os dois campos não vêm.

## Passos de implementação

1. Backend proxy: um módulo só de servidor que lê VANTUNI_PARTNER_KEY, chama GET /api/v1/partner/categories, /benefits e /usage com Authorization: Bearer, e transforma 400 e 429 (com Retry-After) em respostas claras para o app; os demais erros viram uma mensagem genérica, sem vazar a chave.
2. Endpoint de busca: uma rota do backend (ex.: GET /api/beneficios) que repassa category ou moment, cursor, q e limit e acrescenta subject = HMAC do id do usuário logado. No app, a busca espera 300 ms de digitação, cancela a anterior, ignora respostas antigas e usa page.nextCursor no "carregar mais".
3. Cartão de oferta: logo (logoUrl), marca (partnerName), título, desconto (discountLabel), descrição, cupom com botão de copiar quando type = coupon, o selo do campo seal quando vier e o botão "Ver oferta" que abre o url exatamente como veio (nova aba ou navegador do sistema). Inclua os estados de carregando, vazio ("nenhuma oferta encontrada") e erro com "tentar de novo".
4. Página de categorias e momentos: menu com os momentos de GET /api/v1/partner/categories (padrões: Comer bem, Se cuidar, Viajar, Lazer, Família e pets, Compras) e filtro por category ou moment (nunca os dois).
5. Medição de uso: envie subject em toda listagem de usuário logado (é o que conta usuários ativos) e crie uma visão só para administradores com GET /api/v1/partner/usage (chamadas, cliques e ativos do mês atual e do anterior).
6. Testes: simule a API (fixtures do formato da OpenAPI) e cubra o proxy, o 429 com Retry-After, a busca sem cursor ao mudar q e o url inalterado.

## Teste rápido de conexão

Depois que a chave estiver configurada, rode no servidor (nunca no navegador) e confira 200 com data.categories:
curl -sS "https://app.vantuni.com.br/api/v1/partner/categories" -H "Authorization: Bearer $VANTUNI_PARTNER_KEY"
401 = chave ausente ou errada; 403 = conta suspensa. Não imprima a chave no terminal.

## Checklist de aceite

- [ ] Nenhum arquivo do app, do navegador ou do repositório contém a chave; o servidor lê VANTUNI_PARTNER_KEY e falha com mensagem clara se ela faltar.
- [ ] Toda chamada à Vantuni sai do backend, com Authorization: Bearer; o navegador só chama o backend do app.
- [ ] O subject é HMAC-SHA256 do id interno com segredo próprio, estável; nenhum dado pessoal é enviado.
- [ ] O link da oferta abre exatamente o url recebido (comparar byte a byte num teste).
- [ ] A busca envia q ao backend com espera de ~300 ms e ignora respostas antigas; mudar a busca recomeça sem cursor.
- [ ] "Carregar mais" usa page.nextCursor e para quando ele é null.
- [ ] Em 429 o app mostra um aviso e só tenta de novo depois do Retry-After.
- [ ] O cartão mostra logo, marca, título, desconto, cupom (quando type = coupon) e o selo "Parceiro Vantuni" quando seal vier.
- [ ] Há uma página ou menu com as categorias e os momentos vindos de GET /api/v1/partner/categories.
- [ ] O consumo (GET /api/v1/partner/usage) aparece só para administradores.
- [ ] Testes automatizados cobrem o proxy (sem chave no cliente), o 429 com Retry-After e o url inalterado.

## Entrega (responda neste formato)

- Arquivos criados e alterados, com uma linha sobre cada um.
- Variáveis de ambiente que precisam ser configuradas (só os nomes, nunca valores).
- Como rodar e onde ver a área de benefícios no app.
- O checklist de aceite marcado item a item, com o que comprova cada um.
- Pendências ou decisões que dependem do usuário.

## Referências

- [Guia completo](references/guia-completo.md): parâmetros, erros, limites, cache e código de exemplo (Next.js App Router).
- O projeto de exemplo deste repositório (lib/vantuni.ts, app/api/beneficios, components/) pode ser copiado e adaptado.
- Resumo para agentes: https://app.vantuni.com.br/api-beneficios/llms.txt
