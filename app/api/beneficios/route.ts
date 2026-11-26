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
