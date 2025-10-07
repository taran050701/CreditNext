"use client";

import { useState } from "react";
import { CardFilters, searchCards } from "../lib/api";

interface FiltersProps {
  value: CardFilters;
  onChange: (value: CardFilters) => void;
}

const CATEGORIES = [
  "groceries",
  "travel",
  "dining",
  "gas",
  "online",
  "streaming",
  "utilities",
  "subscriptions",
  "bookstores",
  "transit",
  "rideshare",
  "home improvement"
];

type PreviewCard = Awaited<ReturnType<typeof searchCards>>["cards"][number];

export function Filters({ value, onChange }: FiltersProps) {
  const [preview, setPreview] = useState<PreviewCard[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function update(partial: Partial<CardFilters>) {
    onChange({ ...value, ...partial });
  }

  async function handlePreview() {
    setIsLoading(true);
    setError(null);
    try {
      const result = await searchCards(value);
      setPreview(result.cards.slice(0, 4));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to fetch cards. Is the API running?"
      );
    } finally {
      setIsLoading(false);
    }
  }

  function handleReset() {
    onChange({
      annualFeeLte: undefined,
      category: undefined,
      studentOnly: false,
      introAprZero: false
    });
    setPreview([]);
    setError(null);
  }

  return (
    <aside className="rounded-3xl border border-slate-200 bg-white/90 p-6 shadow-panel backdrop-blur">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900">Filters</h2>
        <button
          type="button"
          onClick={handleReset}
          className="text-xs uppercase tracking-wide text-slate-500 hover:text-slate-700"
        >
          Reset
        </button>
      </div>
      <p className="mt-1 text-sm text-slate-600">
        Tailor the next question by combining natural language with structured filters.
      </p>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-2 text-sm">
          <span className="text-slate-700">Maximum annual fee</span>
          <input
            type="number"
            min={0}
            value={value.annualFeeLte ?? ""}
            onChange={(event) =>
              update({
                annualFeeLte:
                  event.target.value === "" ? undefined : Number(event.target.value)
              })
            }
            className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-900 placeholder:text-slate-400"
            placeholder="e.g. 50"
          />
        </label>

        <label className="flex items-center gap-3 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={Boolean(value.studentOnly)}
            onChange={(event) => update({ studentOnly: event.target.checked })}
            className="h-4 w-4 rounded border-slate-300 bg-white text-brand-500 focus:ring-brand-400"
          />
          Student only
        </label>

        <label className="flex flex-col gap-2 text-sm">
          <span className="text-slate-700">Category focus</span>
          <select
            value={value.category ?? ""}
            onChange={(event) =>
              update({ category: event.target.value || undefined })
            }
            className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-900"
          >
            <option value="">All categories</option>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-3 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={Boolean(value.introAprZero)}
            onChange={(event) => update({ introAprZero: event.target.checked })}
            className="h-4 w-4 rounded border-slate-300 bg-white text-brand-500 focus:ring-brand-400"
          />
          0% intro APR
        </label>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handlePreview}
          disabled={isLoading}
          className="inline-flex items-center rounded-full bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoading ? "Loading…" : "Preview matches"}
        </button>
        {error && <span className="text-sm text-rose-500">{error}</span>}
        {!error && !isLoading && preview.length > 0 && (
          <span className="text-sm text-slate-600">
            Showing {preview.length} of {preview.length < 4 ? preview.length : "several"} cards
          </span>
        )}
      </div>

      {preview.length > 0 && (
        <ul className="mt-4 space-y-3 text-sm text-slate-700">
          {preview.map((card) => (
            <li
              key={card.id}
              className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm"
            >
              <p className="font-semibold text-slate-900">{card.card_name}</p>
              <div className="mt-1 flex flex-wrap gap-2 text-xs text-slate-600">
                <span>Annual fee: ${card.annual_fee}</span>
                <span>Intro APR: {card.intro_apr}</span>
                <span>{card.rewards}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
