import Image from "next/image";
import type { Metadata } from "next";
import Link from "next/link";
import { ReactNode } from "react";

export const metadata: Metadata = {
  title: "CreditNext",
  description: "CreditNext helps students discover and compare credit cards with reliable sources."
};

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <main className="relative mx-auto flex min-h-screen max-w-5xl flex-col gap-8 px-6 pb-16 pt-12 md:px-10">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-daybreak-gradient opacity-70" />
      <nav className="flex items-center justify-between rounded-full bg-white/90 px-6 py-3 text-sm shadow-panel ring-1 ring-white/60 backdrop-blur supports-[backdrop-filter]:bg-white/75">
        <Link href="/" className="flex items-center gap-3 group">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-brand-400 via-brand-300 to-amber-200 shadow-panel/40 ring-1 ring-white/70 group-hover:scale-105 transition">
            <Image
              src="/creditnext-logo.svg"
              alt="CreditNext logo"
              width={36}
              height={36}
              priority
            />
          </span>
          <div className="flex flex-col leading-tight">
            <span className="text-lg font-semibold text-slate-900 group-hover:text-brand-600 transition">
              CreditNext
            </span>
            <span className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Student card insight
            </span>
          </div>
        </Link>
        <div className="flex items-center gap-4">
          <Link
            href="/compare"
            className="rounded-full border border-transparent px-3 py-1.5 font-medium text-brand-600 transition hover:border-brand-100 hover:bg-brand-50 hover:text-brand-700"
          >
            Compare cards
          </Link>
          <a
            href="https://example.com/campus-saver"
            className="rounded-full border border-transparent px-3 py-1.5 font-medium text-brand-600 transition hover:border-brand-100 hover:bg-brand-50 hover:text-brand-700"
          >
            Sample source
          </a>
        </div>
      </nav>
      <div className="relative flex-1">{children}</div>
    </main>
  );
}
