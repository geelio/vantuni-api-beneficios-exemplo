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
