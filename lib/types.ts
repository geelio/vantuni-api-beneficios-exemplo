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
