'use client';

import { useState } from "react";
import { Chat } from "../../components/Chat";
import { Filters } from "../../components/Filters";
import type { CardFilters } from "../../lib/api";

const initialFilters: CardFilters = {
  annualFeeLte: undefined,
  category: undefined,
  studentOnly: true,
  introAprZero: false
};

export default function HomePage() {
  const [filters, setFilters] = useState<CardFilters>(initialFilters);

  return (
    <div className="flex flex-col gap-10 lg:flex-row">
      <div className="space-y-6 lg:w-72 lg:flex-shrink-0">
        <header className="rounded-3xl border border-slate-200 bg-white/90 p-6 shadow-panel backdrop-blur">
          <h1 className="text-2xl font-semibold text-slate-900">Welcome to CreditNext</h1>
          <p className="mt-2 text-sm text-slate-600">
            Retrieval-augmented chatbot that compares student credit cards, highlights
            rewards, and shares cited sources.
          </p>
          <p className="mt-3 text-xs text-slate-500">
            Disclaimer: Dummy data for demo purposes. Always verify card terms with the
            issuer before applying.
          </p>
        </header>
        <Filters value={filters} onChange={setFilters} />
      </div>
      <div className="flex-1">
        <Chat filters={filters} />
      </div>
    </div>
  );
}
