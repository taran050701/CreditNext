"use client";

import { z } from "zod";

const DEFAULT_TIMEOUT = 15000;
export const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8000";

const askResponseSchema = z.object({
  answer: z.string(),
  intent: z.string(),
  sources: z.array(
    z.object({
      id: z.string(),
      card_name: z.string()
    })
  ),
  matches: z.array(
    z.object({
      id: z.string(),
      card_name: z.string(),
      score: z.number(),
      key_fields: z.record(z.any())
    })
  )
});

const cardSchema = z.object({
  id: z.string(),
  card_name: z.string(),
  issuer: z.string().optional(),
  annual_fee: z.number(),
  intro_apr: z.string(),
  regular_apr: z.string(),
  intro_bonus: z.string(),
  rewards: z.string(),
  categories: z.array(z.string()),
  student_eligibility: z.boolean(),
  foreign_tx_fee: z.string(),
  credit_needed: z.string(),
  source_url: z.string().optional()
});

const cardsSearchSchema = z.object({
  total: z.number(),
  cards: z.array(cardSchema)
});

async function fetchWithTimeout<T>(
  input: RequestInfo | URL,
  init?: RequestInit,
  timeout = DEFAULT_TIMEOUT,
  schema?: z.ZodSchema<T>
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(input, {
      ...init,
      signal: controller.signal
    });
    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }
    const data = await response.json();
    return schema ? schema.parse(data) : (data as T);
  } finally {
    clearTimeout(timer);
  }
}

export interface AskPayload {
  query: string;
  top_k?: number;
}

export function askCards(payload: AskPayload) {
  return fetchWithTimeout(
    `${API_BASE}/ask`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    },
    DEFAULT_TIMEOUT,
    askResponseSchema
  );
}

export interface CardFilters {
  annualFeeLte?: number | null;
  category?: string;
  studentOnly?: boolean;
  introAprZero?: boolean;
}

export function searchCards(filters: CardFilters) {
  const params = new URLSearchParams();
  if (filters.annualFeeLte != null && filters.annualFeeLte !== undefined) {
    params.append("annual_fee_lte", String(filters.annualFeeLte));
  }
  if (filters.category) {
    params.append("category", filters.category);
  }
  if (filters.studentOnly) {
    params.append("student_only", "true");
  }
  if (filters.introAprZero) {
    params.append("intro_apr_0", "true");
  }

  const url = `${API_BASE}/cards/search${params.toString() ? `?${params}` : ""}`;
  return fetchWithTimeout(url, { method: "GET" }, DEFAULT_TIMEOUT, cardsSearchSchema);
}
