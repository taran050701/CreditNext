"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export interface Match {
  id: string;
  card_name: string;
  score: number;
  key_fields: Record<string, unknown>;
}

interface AnswerProps {
  answer: string;
  matches: Match[];
  intent: string;
}

function ComparisonTable({ matches }: { matches: Match[] }) {
  const rows = matches.slice(0, 2);
  return (
    <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
      <table className="min-w-full divide-y divide-slate-200 text-sm text-slate-700">
        <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-4 py-3 text-left">Card</th>
            <th className="px-4 py-3 text-left">Annual Fee</th>
            <th className="px-4 py-3 text-left">Intro APR</th>
            <th className="px-4 py-3 text-left">Bonus</th>
            <th className="px-4 py-3 text-left">Rewards</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 bg-white">
          {rows.map((match) => {
            const fields = match.key_fields;
            return (
              <tr key={match.id}>
                <td className="px-4 py-3 font-medium text-slate-900">{match.card_name}</td>
                <td className="px-4 py-3">{fields?.annual_fee ?? "N/A"}</td>
                <td className="px-4 py-3">{fields?.intro_apr ?? "N/A"}</td>
                <td className="px-4 py-3">{fields?.intro_bonus ?? "N/A"}</td>
                <td className="px-4 py-3">{fields?.rewards ?? "N/A"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function Answer({ answer, matches, intent }: AnswerProps) {
  const [open, setOpen] = useState(false);
  const markdown = answer.replace("[[COMPARE_TABLE]]", "").trim();
  const showCompareTable = intent === "COMPARE" && matches.length >= 2;

  return (
    <div className="w-full rounded-3xl border border-slate-200 bg-white p-6 shadow-panel">
      <div className="prose max-w-none text-sm leading-relaxed md:text-base">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{markdown}</ReactMarkdown>
      </div>
      {showCompareTable && <ComparisonTable matches={matches} />}
      {matches.length > 0 && (
        <div className="mt-6">
          <button
            type="button"
            className="flex items-center gap-2 text-sm font-medium text-brand-500 transition hover:text-brand-600"
            onClick={() => setOpen((prev) => !prev)}
            aria-expanded={open}
          >
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-brand-300 text-xs text-brand-600">
              {matches.length}
            </span>
            <span>Top matches</span>
            <span className="text-xs uppercase tracking-wide text-slate-500">
              {intent}
            </span>
          </button>
          {open && (
            <ul className="mt-4 space-y-3">
              {matches.map((match) => (
                <li
                  key={match.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {match.card_name}
                      </p>
                      <p className="text-xs uppercase tracking-wide text-slate-500">
                        Score: {match.score.toFixed(3)}
                      </p>
                    </div>
                  </div>
                  <dl className="mt-3 grid grid-cols-1 gap-2 text-xs text-slate-600 sm:grid-cols-2">
                    {Object.entries(match.key_fields).map(([label, value]) => (
                      <div key={label}>
                        <dt className="font-semibold uppercase tracking-wide text-slate-500">
                          {label.replace(/_/g, " ")}
                        </dt>
                        <dd>{String(value ?? "N/A")}</dd>
                      </div>
                    ))}
                  </dl>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
