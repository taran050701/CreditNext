# CreditNext – Student Card RAG Chatbot

Retrieval-augmented chatbot that recommends and compares student credit cards using a local JSON knowledge base, sentence-transformer embeddings, FAISS retrieval, a FastAPI backend, and a Next.js 14 frontend.

## Quickstart

Open two terminals from the repository root.

**Terminal 1 – API**

```bash
cd student-rag-cards/api
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python -m rag.ingest
uvicorn main:app --reload --port 8002
```

**Terminal 2 – Web**

```bash
cd student-rag-cards/web
pnpm install   # or npm install / yarn
cp .env.local.example .env.local
pnpm dev       # runs at http://localhost:3000
```

Visit the home page for chat + filters, or `/compare` for the comparison workflow.

## Example queries

- “Best student card with no annual fee and grocery rewards”
- “Compare Campus Saver Student vs Travel Lite Student”
- “0% intro APR and no foreign transaction fee”

## Knowledge base

Cards live in [`data/cards.json`](data/cards.json) with the schema:

```json
{
  "id": "cc01",
  "card_name": "Campus Saver Student",
  "issuer": "Bank A",
  "annual_fee": 0,
  "intro_apr": "0% for 12 months",
  "regular_apr": "16.99% - 24.99% VAR",
  "intro_bonus": "15k points after $500/3mo",
  "rewards": "3% groceries, 1% everything else",
  "categories": ["groceries", "online"],
  "student_eligibility": true,
  "foreign_tx_fee": "0%",
  "credit_needed": "Fair",
  "notes": "No authorized user fee",
  "source_url": "https://example.com/campus-saver"
}
```

Add more cards by editing the JSON, then rerun `python -m rag.ingest` (or `POST /ingest`) to regenerate embeddings and FAISS artifacts.

## Architecture

```
┌────────────────────┐        ┌─────────────────────┐
│ Next.js 14 (App)   │  HTTP  │ FastAPI /ask,/ingest│
│ Tailwind chat UI   │ ─────▶ │ Intent router       │
│ Filters & compare  │        │ (FAQ/FILTER/COMPARE)│
└────────────────────┘        └─────────┬───────────┘
                                         │
                                         ▼
                                ┌───────────────────┐
                                │ RAG layer         │
                                │ MiniLM embeddings │
                                │ FAISS vector store│
                                └─────────┬─────────┘
                                          │
                                          ▼
                                ┌───────────────────┐
                                │ data/cards.json   │
                                │ meta.pkl/index    │
                                └───────────────────┘
```

## Backend (FastAPI)

- `POST /ask`: RAG answer with concise summary, bullets, sources, and disclaimer.
- `POST /ingest`: Rebuild embeddings from the JSON knowledge base.
- `GET /cards/search`: Filtered metadata lookups for the frontend filters.
- `GET /health`: Simple status ping.

The backend lazily loads the sentence-transformer model and FAISS index. Embeddings persist to `data/index.faiss` and `data/meta.pkl`. CORS defaults to allowing `http://localhost:3000` and `http://localhost:3003`; override via `FRONTEND_ORIGINS` in `.env`.

## Frontend (Next.js 14)

- Dark, glassmorphism-styled chat with sample prompts and markdown answers.
- Filter panel integrates with `/cards/search` and can enrich chat prompts.
- `/compare` route triggers COMPARE intent and renders the markdown table.

Tailwind configuration supports prefers-color-scheme dark mode implicitly.

## Testing

`pytest` tests the filter logic and compare intent:

```bash
cd student-rag-cards/api
pytest
```

## Adding cards

1. Append a new entry to `data/cards.json` following the schema above.
2. Re-run `python -m rag.ingest` (or call `POST /ingest`).
3. Restart the API if the model files were not already loaded.
