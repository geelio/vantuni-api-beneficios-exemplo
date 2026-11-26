import { proxyErrorResponse, vantuniGet } from "../../../../lib/vantuni";

/** Troque pela checagem de administrador da SUA autenticação. O consumo da conta não é para o usuário final. */
async function isAdmin(): Promise<boolean> {
  return false;
}

// Medição de uso: chamadas, cliques e usuários ativos do mês atual e do anterior (para o painel interno do app).
export async function GET(): Promise<Response> {
  if (!(await isAdmin())) return Response.json({ error: { code: "FORBIDDEN", message: "Somente administradores." } }, { status: 403 });
  try {
    return Response.json(await vantuniGet("/api/v1/partner/usage"), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return proxyErrorResponse(error);
  }
}
