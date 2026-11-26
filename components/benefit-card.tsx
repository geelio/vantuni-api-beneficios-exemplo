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
