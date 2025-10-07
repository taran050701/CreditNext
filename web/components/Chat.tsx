"use client";

import { FormEvent, useMemo, useState } from "react";
import { API_BASE, askCards, type CardFilters } from "../lib/api";
import { Answer, type Match } from "./Answer";

type Role = "user" | "assistant";

interface Message {
  id: string;
  role: Role;
  content: string;
  matches?: Match[];
  intent?: string;
}

const SAMPLE_PROMPTS = [
  "Best student card with no annual fee and grocery rewards",
  "Compare Campus Saver Student vs Travel Lite Student",
  "0% intro APR and no foreign transaction fee"
];

const initialMessages: Message[] = [
  {
    id: "assistant-intro",
    role: "assistant",
    content:
      "Hi there! Ask about student credit cards, filter by perks, or compare two cards. I will reference the knowledge base and cite sources for you.",
    matches: [],
    intent: "FAQ"
  }
];

function buildQueryWithFilters(query: string, filters: CardFilters) {
  let prompt = query.trim();
  if (!prompt) {
    return prompt;
  }
  if (filters.studentOnly) {
    prompt += " student only cards";
  }
  if (filters.annualFeeLte != null && filters.annualFeeLte !== undefined) {
    prompt += ` annual fee under $${filters.annualFeeLte}`;
  }
  if (filters.category) {
    prompt += ` category ${filters.category}`;
  }
  if (filters.introAprZero) {
    prompt += " 0% intro APR";
  }
  return prompt;
}

export interface ChatProps {
  filters: CardFilters;
}

export function Chat({ filters }: ChatProps) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = useMemo(
    () => input.trim().length > 0 && !isLoading,
    [input, isLoading]
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) {
      return;
    }

    const query = buildQueryWithFilters(input, filters);
    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      content: query
    };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setError(null);
    setIsLoading(true);

    try {
      const response = await askCards({ query, top_k: 5 });
      const assistantMessage: Message = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: response.answer,
        matches: response.matches,
        intent: response.intent
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-wrap gap-2">
        {SAMPLE_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 transition hover:border-brand-300 hover:text-brand-600"
            onClick={() => setInput(prompt)}
          >
            {prompt}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {messages.map((message) =>
          message.role === "assistant" ? (
            <Answer
              key={message.id}
              answer={message.content}
              matches={message.matches ?? []}
              intent={message.intent ?? "FAQ"}
            />
          ) : (
            <div
              key={message.id}
              className="ml-auto max-w-[80%] rounded-3xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-800 shadow-sm"
            >
              {message.content}
            </div>
          )
        )}
        {isLoading && (
          <div className="animate-pulse rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">
            Fetching answer…
          </div>
        )}
        {error && (
          <p className="text-sm text-rose-500">
            {error} — check that the API at <code>{API_BASE}</code> is running.
          </p>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-slate-200 bg-white/95 shadow-panel backdrop-blur"
      >
        <label htmlFor="chat-input" className="sr-only">
          Ask about student credit cards
        </label>
        <textarea
          id="chat-input"
          className="h-32 w-full resize-none rounded-3xl bg-transparent px-6 py-4 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none"
          placeholder="Ask for the best student card, apply filters, or compare two cards…"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          disabled={isLoading}
        />
        <div className="flex items-center justify-between border-t border-slate-200 px-6 py-3">
          <p className="text-xs text-slate-500">
            Responses cite data from <code>data/cards.json</code>.
          </p>
          <button
            type="submit"
            className="inline-flex items-center rounded-full bg-brand-500 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-400 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={!canSubmit}
          >
            {isLoading ? "Sending…" : "Send"}
          </button>
        </div>
      </form>
    </section>
  );
}
