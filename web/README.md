# CreditNext Web App

Next.js 14 frontend for the student credit-card chatbot. Provides chat, filter preview, and comparison UI with Tailwind-based dark theme.

## Scripts

- `pnpm dev` – run the development server at http://localhost:3000
- `pnpm build` – production build
- `pnpm start` – start production build

## Environment

Set `NEXT_PUBLIC_API_BASE` in `.env.local` (defaults to `http://localhost:8002`).

```
cp .env.local.example .env.local
```

## Structure

- `app/(site)/page.tsx` – main CreditNext chat experience with filters
- `app/(site)/compare/page.tsx` – comparison workflow
- `components/` – chat, answer renderer, filters
- `lib/api.ts` – API helper with zod validation

Tailwind config lives in `tailwind.config.ts` with a custom aurora gradient and glassmorphism elevations.
