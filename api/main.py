from __future__ import annotations

import sys
import os
from pathlib import Path
from typing import Any, Dict, List, Optional

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, validator

BASE_DIR = Path(__file__).resolve().parent.parent
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

load_dotenv()

from rag.ingest import run_ingest  # noqa: E402
from rag.retriever import RAGRetriever, get_retriever  # noqa: E402


class AskRequest(BaseModel):
    query: str = Field(..., min_length=3, description="User natural language query")
    top_k: int = Field(5, ge=1, le=10)


class AskResponse(BaseModel):
    answer: str
    intent: str
    sources: List[Dict[str, str]]
    matches: List[Dict[str, Any]]


class IngestResponse(BaseModel):
    indexed: int
    message: str


class CardResult(BaseModel):
    id: str
    card_name: str
    issuer: Optional[str]
    annual_fee: int
    intro_apr: str
    regular_apr: str
    intro_bonus: str
    rewards: str
    categories: List[str]
    student_eligibility: bool
    foreign_tx_fee: str
    credit_needed: str
    source_url: Optional[str]

    @validator("categories", pre=True)
    def ensure_list(cls, value: Any) -> List[str]:
        if isinstance(value, list):
            return value
        if value is None:
            return []
        if isinstance(value, str):
            return [value]
        return list(value)


class CardsSearchResponse(BaseModel):
    total: int
    cards: List[CardResult]


app = FastAPI(title="CreditNext API", version="0.1.0")

frontend_origins = os.environ.get(
    "FRONTEND_ORIGINS",
    "http://localhost:3000,http://localhost:3003",
)
allowed_origins = [origin.strip() for origin in frontend_origins.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins or ["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def ensure_retriever() -> RAGRetriever:
    retriever = get_retriever()
    # Accessing cards triggers load; handle missing artifacts gracefully.
    try:
        _ = retriever.cards
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    return retriever


@app.get("/health")
def health_check() -> Dict[str, str]:
    return {"status": "ok"}


@app.post("/ingest", response_model=IngestResponse)
def ingest() -> IngestResponse:
    indexed = run_ingest()
    get_retriever().refresh()
    return IngestResponse(indexed=indexed, message="Rebuilt embeddings and index.")


@app.post("/ask", response_model=AskResponse)
def ask_cards(payload: AskRequest) -> AskResponse:
    retriever = ensure_retriever()
    result = retriever.retrieve(query=payload.query, top_k=payload.top_k)
    return AskResponse(**result)


@app.get("/cards/search", response_model=CardsSearchResponse)
def search_cards(
    annual_fee_lte: Optional[int] = Query(None, ge=0),
    category: Optional[str] = Query(None),
    student_only: bool = Query(False),
    intro_apr_0: bool = Query(False),
) -> CardsSearchResponse:
    retriever = ensure_retriever()

    filters: Dict[str, Any] = {}
    if annual_fee_lte is not None:
        filters["annual_fee_lte"] = annual_fee_lte
    if category:
        filters["category"] = category.lower()
    if student_only:
        filters["student_only"] = True
    if intro_apr_0:
        filters["intro_apr_0"] = True

    indices = retriever.filter_indices(filters)
    cards: List[CardResult] = []
    for idx in indices:
        card = retriever.cards[idx]
        cards.append(CardResult(**card))

    return CardsSearchResponse(total=len(cards), cards=cards)
