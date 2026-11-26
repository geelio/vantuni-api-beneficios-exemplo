import { BenefitSearch } from "../../components/benefit-search";
import type { CategoriesResponse } from "../../lib/types";
import { vantuniGet } from "../../lib/vantuni";

export const dynamic = "force-dynamic";

// Página de benefícios: momentos (menu) vindos da API e a busca no catálogo inteiro.
export default async function BenefitsPage() {
  let moments: CategoriesResponse["data"]["moments"] = [];
  try {
    moments = (await vantuniGet<CategoriesResponse>("/api/v1/partner/categories")).data.moments;
  } catch {
    // Sem os momentos, a busca continua funcionando.
  }
  return (
    <main style={{ maxWidth: 1080, margin: "0 auto", padding: 16, display: "grid", gap: 16 }}>
      <h1 style={{ margin: 0 }}>Benefícios</h1>
      <BenefitSearch moments={moments} />
    </main>
  );
}
