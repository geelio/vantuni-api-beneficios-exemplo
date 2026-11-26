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
