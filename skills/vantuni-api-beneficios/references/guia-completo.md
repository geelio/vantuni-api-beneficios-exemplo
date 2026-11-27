# Vantuni · API de Benefícios: guia completo para agentes de IA

> Tudo o que um agente precisa para integrar o catálogo de benefícios da Vantuni num app. Contrato exato em https://app.vantuni.com.br/api/v1/partner/openapi.json.

## Regras críticas

1. **Chave só no servidor.** A chave fica só no servidor, lida da variável de ambiente VANTUNI_PARTNER_KEY. Nunca no app, no navegador, no código-fonte, no repositório, em logs ou no prompt. A API não envia CORS: chamada direta do navegador não funciona de propósito.
2. **Backend próprio (proxy).** O app conversa só com um backend seu, que guarda a chave e chama a Vantuni. O proxy repassa apenas os parâmetros category, moment, cursor, q e limit, e acrescenta o subject do usuário logado.
3. **subject por HMAC, sem dado pessoal.** subject = HMAC-SHA256 do id interno da pessoa com um segredo só seu (VANTUNI_SUBJECT_SECRET), estável para a mesma pessoa. Nunca CPF, telefone, e-mail, nome ou placa (números de 10 a 14 dígitos e e-mails voltam 400). Até 128 caracteres A-Za-z0-9._:-.
4. **Entregue a URL assinada exatamente como veio.** O campo url da oferta é um link assinado (/r/{id}?p=…&sig=…). Não monte, não encurte, não reescreva nem acrescente parâmetros: qualquer mudança invalida a assinatura e o link responde 404.
5. **Busque no catálogo inteiro.** Para buscar, envie q à API pelo backend. Filtrar só a página já carregada não pesquisa o catálogo inteiro. Espere ~300 ms após a digitação, cancele a busca anterior e ignore respostas antigas. Ao mudar q ou o filtro, descarte o cursor.
6. **Paginação por cursor.** Envie exatamente o page.nextCursor recebido, com os mesmos filtros e o mesmo q. limit de 1 a 50 (padrão 20). nextCursor null = última página.
7. **Respeite o 429.** Em 429, espere os segundos do cabeçalho Retry-After antes de tentar de novo; nada de repetição em laço. 429 nunca vem como lista vazia. 503 também pode trazer Retry-After.
8. **Selo do parceiro direto.** Quando a oferta trouxer directPartner: true, mostre o selo do campo seal ("Parceiro Vantuni") no cartão. Nas demais ofertas os dois campos não vêm.

## Autenticação

- Cabeçalho: `Authorization: Bearer <chave>`, com a chave lida de `VANTUNI_PARTNER_KEY` no servidor.
- A chave (`vpa_…`, 47 caracteres) é gerada no painel do cliente (Chaves) e aparece uma única vez. Chave de teste temporária vence e passa a responder 401.
- Base: https://app.vantuni.com.br. Sem CORS: só servidor a servidor.

## Endpoints

- GET https://app.vantuni.com.br/api/v1/partner/categories → {data:{categories:[{slug,name,benefits}],moments:[{slug,name,categories,benefits}]}}
- GET https://app.vantuni.com.br/api/v1/partner/benefits?category|moment&limit&cursor&q&subject → {data:[Benefit],page:{nextCursor}}
- GET https://app.vantuni.com.br/api/v1/partner/usage → {data:{current,previous}} (consumo do mês; só para administradores do app)
- GET https://app.vantuni.com.br/r/{id}?p=…&sig=…[&s=…] → 302 para a oferta (não monte: use o url devolvido)

### GET /api/v1/partner/benefits: parâmetros

- `category` ou `moment` (slugs; nunca os dois juntos → 400). Momento inexistente → 404.
- `limit`: 1 a 50 (padrão 20).
- `cursor`: o `page.nextCursor` recebido, sem alterar, com os mesmos filtros e o mesmo `q`. Cursor de outra busca ou de versão antiga → 400 (recomece sem cursor).
- `q`: busca literal por parte do nome da rede ou do título, sem diferenciar maiúsculas e acentos, no catálogo inteiro antes da paginação. Até 120 caracteres. Sem resultado → 200 com `data: []`.
- `country` (opcional, também em /categories): país ou países ISO-3166 alfa-2 (`country=MX` ou `country=BR,MX`), só os liberados para a conta (senão 400). Sem ele, vale o padrão da conta. Com ele, o item traz `countries`, `currency` e `language`.
- `subject`: HMAC-SHA256 do id interno com segredo próprio (`VANTUNI_SUBJECT_SECRET`). Opcional, mas sem ele os cliques não contam como usuários ativos.

### Campos da oferta (Benefit)

`id` (uuid), `title`, `description` (ou null), `discountLabel` (ou null), `partnerName`, `logoUrl` (ou null), `type` (`link` | `coupon`), `couponCode` (só em cupom), `url` (link assinado ou null), `validUntil` (ISO 8601 ou null), `categories` (slugs). Opcionais, só em oferta de parceiro direto: `directPartner: true` e `seal: "Parceiro Vantuni"`.

## Erros

Formato: `{"error":{"code":"…","message":"…"}}` (mensagem em português).

| Status | code | O que fazer |
| --- | --- | --- |
| 400 | INVALID_REQUEST | Corrija filtro, limite, cursor, q ou subject; ao mudar a busca, recomece sem cursor |
| 401 | UNAUTHORIZED | Chave ausente, inválida, vencida ou revogada; confira VANTUNI_PARTNER_KEY |
| 403 | FORBIDDEN | Conta suspensa; fale com a Vantuni |
| 404 | NOT_FOUND | Momento, oferta ou link indisponível (ou link alterado) |
| 429 | RATE_LIMITED | Espere Retry-After segundos; não é cobrada |
| 503 | UNAVAILABLE | Indisponível; respeite Retry-After quando vier |

## Limites e cache

- Limites por conta (todas as chaves somadas), por minuto e por dia (dia civil de São Paulo). Respostas trazem `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Day-Limit`, `X-RateLimit-Day-Remaining` e `X-Usage-Status`.
- Cada chamada atendida (categories, benefits, usage) conta na franquia; chamadas recusadas com 429 não contam.
- Cache privado: categorias 300 s, ofertas 60 s, uso sem cache. Um cache curto no seu backend reduz chamadas.

## Passos recomendados

1. Módulo só de servidor com a chave (`lib/vantuni.ts` abaixo).
2. Rota do backend para a busca (`/api/beneficios`), que acrescenta o subject do usuário logado.
3. Busca com espera de 300 ms, cancelamento e "carregar mais" pelo cursor.
4. Cartão com selo, cupom e o url exatamente como veio.
5. Menu de categorias e momentos.
6. Consumo só para administradores.

## Código de exemplo (Next.js App Router)

Projeto completo, pronto para rodar: https://github.com/geelio/vantuni-api-beneficios-exemplo

### lib/vantuni.ts

```ts
import "server-only";

import { createHmac } from "node:crypto";

// Cliente da API de Benefícios da Vantuni. SÓ NO SERVIDOR: a chave nunca vai para o navegador nem para o repositório.
const VANTUNI_API = "https://app.vantuni.com.br";

type Path = "/api/v1/partner/categories" | "/api/v1/partner/benefits" | "/api/v1/partner/usage";

export class VantuniApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string, readonly retryAfterSeconds: number | null) {
    super(message);
    this.name = "VantuniApiError";
  }
}

function partnerKey(): string {
  const key = process.env.VANTUNI_PARTNER_KEY;
  if (!key) throw new Error("Defina VANTUNI_PARTNER_KEY nas variáveis de ambiente do servidor.");
  return key;
}

/**
 * subject = HMAC-SHA256 do id interno da pessoa com um segredo só seu. Estável para a mesma pessoa e sem dado pessoal
 * (nunca CPF, telefone, e-mail ou nome). O mesmo subject conta 1 usuário ativo por mês.
 */
export function subjectFor(userId: string): string {
  const secret = process.env.VANTUNI_SUBJECT_SECRET;
  if (!secret || secret.length < 32) throw new Error("Defina VANTUNI_SUBJECT_SECRET (32 caracteres ou mais) no servidor.");
  return createHmac("sha256", secret).update(userId).digest("hex");
}

export async function vantuniGet<T>(path: Path, params: Record<string, string | undefined> = {}): Promise<T> {
  const url = new URL(path, VANTUNI_API);
  for (const [name, value] of Object.entries(params)) if (value) url.searchParams.set(name, value);
  const response = await fetch(url, { headers: { Authorization: `Bearer ${partnerKey()}` }, cache: "no-store" });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: { code?: string; message?: string } } | null;
    const retry = Number(response.headers.get("Retry-After"));
    throw new VantuniApiError(response.status, body?.error?.code ?? `HTTP_${response.status}`,
      body?.error?.message ?? "Falha na API da Vantuni.", Number.isFinite(retry) && retry > 0 ? retry : null);
  }
  return (await response.json()) as T;
}

/** Resposta de erro do proxy: repassa 400 e 429 (com Retry-After) e esconde o resto. Nunca inclui a chave. */
export function proxyErrorResponse(error: unknown): Response {
  if (error instanceof VantuniApiError && (error.status === 400 || error.status === 429)) {
    const headers: Record<string, string> = { "Cache-Control": "no-store" };
    if (error.retryAfterSeconds) headers["Retry-After"] = String(error.retryAfterSeconds);
    return Response.json({ error: { code: error.code, message: error.message,
      ...(error.retryAfterSeconds ? { retryAfterSeconds: error.retryAfterSeconds } : {}) } }, { status: error.status, headers });
  }
  console.error("[vantuni] falha", error instanceof VantuniApiError ? `${error.status} ${error.code}` : "inesperada");
  return Response.json({ error: { code: "UPSTREAM", message: "Benefícios indisponíveis agora. Tente de novo em instantes." } },
    { status: 502, headers: { "Cache-Control": "no-store" } });
}
```

### lib/types.ts

```ts
// Tipos da API de Benefícios da Vantuni (iguais à especificação OpenAPI:
// https://app.vantuni.com.br/api/v1/partner/openapi.json). Seguros para o navegador: sem chave.

export type Benefit = {
  id: string;
  title: string;
  description: string | null;
  discountLabel: string | null;
  partnerName: string;
  logoUrl: string | null;
  type: "link" | "coupon";
  couponCode: string | null;
  /** Link assinado: use exatamente como veio. */
  url: string | null;
  validUntil: string | null;
  categories: string[];
  /** Opcionais: só em oferta de parceiro direto da Vantuni. */
  directPartner?: true;
  seal?: string;
};

export type BenefitsPage = { data: Benefit[]; page: { nextCursor: string | null } };

export type Category = { slug: string; name: string; benefits: number };
export type Moment = { slug: string; name: string; categories: string[]; benefits: number };
export type CategoriesResponse = { data: { categories: Category[]; moments: Moment[] } };

/** Erro devolvido pelo backend do app (o proxy). */
export type ProxyError = { error: { code: string; message: string; retryAfterSeconds?: number } };
```

### app/api/beneficios/route.ts

```ts
import type { NextRequest } from "next/server";

import type { BenefitsPage } from "../../../lib/types";
import { proxyErrorResponse, subjectFor, vantuniGet } from "../../../lib/vantuni";

// Backend do app (proxy): o navegador chama /api/beneficios; só este servidor conhece a chave da Vantuni.
const FORWARDED = ["category", "moment", "cursor", "q", "limit"] as const;

/** Troque pelo id do usuário logado na SUA autenticação. Sem usuário, o subject não é enviado. */
async function currentUserId(): Promise<string | null> {
  return null;
}

export async function GET(request: NextRequest): Promise<Response> {
  const params: Record<string, string | undefined> = {};
  for (const name of FORWARDED) params[name] = request.nextUrl.searchParams.get(name)?.slice(0, 200) || undefined;
  const userId = await currentUserId();
  if (userId) params.subject = subjectFor(userId);
  try {
    const page = await vantuniGet<BenefitsPage>("/api/v1/partner/benefits", params);
    return Response.json(page, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return proxyErrorResponse(error);
  }
}
```

### app/api/beneficios/categorias/route.ts

```ts
import type { CategoriesResponse } from "../../../../lib/types";
import { proxyErrorResponse, vantuniGet } from "../../../../lib/vantuni";

// Categorias e momentos para o menu do app (cache curto: o catálogo muda todo dia).
export async function GET(): Promise<Response> {
  try {
    const result = await vantuniGet<CategoriesResponse>("/api/v1/partner/categories");
    return Response.json(result, { headers: { "Cache-Control": "private, max-age=300" } });
  } catch (error) {
    return proxyErrorResponse(error);
  }
}
```

### components/benefit-search.tsx

```tsx
"use client";

import { useEffect, useRef, useState } from "react";

import type { Benefit, BenefitsPage, Moment, ProxyError } from "../lib/types";
import { BenefitCard } from "./benefit-card";

const DEBOUNCE_MS = 300;

/**
 * Busca no catálogo INTEIRO pelo backend do app (q vai para a API; filtrar só a página carregada não pesquisa tudo).
 * Espera 300 ms de digitação, cancela a busca anterior e ignora respostas antigas. Em 429, espera o Retry-After.
 */
export function BenefitSearch({ moments }: { moments: Moment[] }) {
  const [query, setQuery] = useState("");
  const [moment, setMoment] = useState<string | null>(null);
  const [items, setItems] = useState<Benefit[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const latest = useRef(0);

  async function load(cursor: string | null, signal?: AbortSignal) {
    const requestId = ++latest.current;
    const params = new URLSearchParams({ limit: "20" });
    if (query.trim()) params.set("q", query.trim());
    if (moment) params.set("moment", moment);
    if (cursor) params.set("cursor", cursor);
    setLoading(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/beneficios?${params}`, { signal });
      const body = (await response.json()) as BenefitsPage | ProxyError;
      if (requestId !== latest.current) return; // resposta de uma busca anterior
      if ("error" in body) {
        setMessage(response.status === 429
          ? `Muitas consultas. Tente de novo em ${body.error.retryAfterSeconds ?? 60} s.`
          : body.error.message);
        return;
      }
      setItems((current) => (cursor ? [...current, ...body.data] : body.data));
      setNextCursor(body.page.nextCursor);
    } catch (error) {
      if ((error as Error).name !== "AbortError" && requestId === latest.current) setMessage("Não foi possível carregar agora.");
    } finally {
      if (requestId === latest.current) setLoading(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    // Busca ou filtro novo: recomeça sem cursor.
    const timer = setTimeout(() => void load(null, controller.signal), DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, moment]);

  return (
    <section style={{ display: "grid", gap: 16 }}>
      <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} maxLength={120}
        placeholder="Buscar por marca ou oferta" aria-label="Buscar benefícios" />
      <nav aria-label="Momentos" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        <button type="button" aria-pressed={moment === null} onClick={() => setMoment(null)}>Todos</button>
        {moments.filter((item) => item.benefits > 0).map((item) => (
          <button key={item.slug} type="button" aria-pressed={moment === item.slug} onClick={() => setMoment(item.slug)}>
            {item.name}
          </button>
        ))}
      </nav>
      {message ? <p role="status">{message}</p> : null}
      {!loading && !message && items.length === 0 ? <p>Nenhuma oferta encontrada.</p> : null}
      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))" }}>
        {items.map((benefit) => <BenefitCard key={benefit.id} benefit={benefit} />)}
      </div>
      {nextCursor ? (
        <button type="button" disabled={loading} onClick={() => void load(nextCursor)}>
          {loading ? "Carregando…" : "Carregar mais"}
        </button>
      ) : null}
    </section>
  );
}
```

### components/benefit-card.tsx

```tsx
"use client";

import { useState } from "react";

import type { Benefit } from "../lib/types";

/** Cartão de oferta: selo do parceiro direto, cupom e o link assinado exatamente como veio da API. */
export function BenefitCard({ benefit }: { benefit: Benefit }) {
  const [copied, setCopied] = useState(false);
  async function copyCoupon() {
    if (!benefit.couponCode) return;
    try {
      await navigator.clipboard.writeText(benefit.couponCode);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }
  return (
    <article style={{ border: "1px solid #e2e8f0", borderRadius: 12, padding: 16, display: "grid", gap: 8 }}>
      <header style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {benefit.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={benefit.logoUrl} alt="" width={40} height={40} style={{ objectFit: "contain", borderRadius: 8 }} />
        ) : null}
        <div>
          <p style={{ margin: 0, fontSize: 13, color: "#475569" }}>{benefit.partnerName}</p>
          {benefit.seal ? (
            <span style={{ fontSize: 12, fontWeight: 600, color: "#0f766e" }}>{benefit.seal}</span>
          ) : null}
        </div>
      </header>
      <h3 style={{ margin: 0, fontSize: 16 }}>{benefit.title}</h3>
      {benefit.discountLabel ? <strong>{benefit.discountLabel}</strong> : null}
      {benefit.description ? <p style={{ margin: 0, color: "#475569" }}>{benefit.description}</p> : null}
      {benefit.type === "coupon" && benefit.couponCode ? (
        <button type="button" onClick={() => void copyCoupon()}>
          {copied ? "Cupom copiado" : `Copiar cupom ${benefit.couponCode}`}
        </button>
      ) : null}
      {benefit.url ? (
        <a href={benefit.url} target="_blank" rel="noopener noreferrer">
          Ver oferta
        </a>
      ) : null}
    </article>
  );
}
```
