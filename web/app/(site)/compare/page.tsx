'use client';

import { FormEvent, useState } from "react";
import { Answer, type Match } from "../../../components/Answer";
import { askCards } from "../../../lib/api";

interface CompareResult {
  answer: string;
  matches: Match[];
  intent: string;
}

const COMPARE_SUGGESTIONS = [
  ["Campus Saver Student", "Travel Lite Student"],
  ["Scholars Choice Cashback", "Tech Perks Student"],
  ["Global Explorer Student", "Green Fuel Student"]
];

export default function ComparePage() {
  const [firstCard, setFirstCard] = useState("");
  const [secondCard, setSecondCard] = useState("");
  const [result, setResult] = useState<CompareResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = `Compare ${firstCard} vs ${secondCard}`;
    setIsLoading(true);
    setError(null);
    try {
      const response = await askCards({ query, top_k: 5 });
      setResult({
        answer: response.answer,
        matches: response.matches,
        intent: response.intent
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to compare cards right now."
      );
    } finally {
      setIsLoading(false);
    }
  }

  function applySuggestion([a, b]: [string, string]) {
    setFirstCard(a);
    setSecondCard(b);
  }

  return (
    <div className="space-y-6">
      <header className="rounded-3xl border border-slate-200 bg-white/90 p-6 shadow-panel backdrop-blur">
        <h1 className="text-2xl font-semibold text-slate-900">Compare cards</h1>
        <p className="mt-2 text-sm text-slate-600">
          Enter two student credit cards and get a side-by-side retrieval-augmented
          comparison with sources and key metrics.
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        {COMPARE_SUGGESTIONS.map((pair) => (
          <button
            key={pair.join("-")}
            type="button"
            className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 transition hover:border-brand-300 hover:text-brand-600"
            onClick={() => applySuggestion(pair as [string, string])}
          >
            {pair[0]} vs {pair[1]}
          </button>
        ))}
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid gap-4 rounded-3xl border border-slate-200 bg-white/95 p-6 shadow-panel backdrop-blur md:grid-cols-2"
      >
        <label className="flex flex-col gap-2 text-sm text-slate-700">
          First card
          <input
            type="text"
            value={firstCard}
            onChange={(event) => setFirstCard(event.target.value)}
            required
            placeholder="Campus Saver Student"
            className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900"
          />
        </label>
        <label className="flex flex-col gap-2 text-sm text-slate-700">
          Second card
          <input
            type="text"
            value={secondCard}
            onChange={(event) => setSecondCard(event.target.value)}
            required
            placeholder="Travel Lite Student"
            className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900"
          />
        </label>
        <div className="md:col-span-2 flex items-center justify-end gap-3">
          {error && <span className="text-sm text-rose-500">{error}</span>}
          <button
            type="submit"
            className="inline-flex items-center rounded-full bg-brand-500 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-400 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={isLoading}
          >
            {isLoading ? "Comparing…" : "Compare"}
          </button>
        </div>
      </form>

      {result && (
        <Answer answer={result.answer} matches={result.matches} intent={result.intent} />
      )}
    </div>
  );
}
