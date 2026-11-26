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
