import sys
from pathlib import Path

import pytest

BASE_DIR = Path(__file__).resolve().parents[2]
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

from rag.ingest import run_ingest
from rag.retriever import RAGRetriever


@pytest.fixture(scope="module")
def retriever() -> RAGRetriever:
    run_ingest()
    rag = RAGRetriever()
    return rag


def test_no_annual_fee_filter_excludes_fee_cards(retriever: RAGRetriever):
    result = retriever.retrieve("student card with no annual fee", top_k=5)
    assert result["intent"] == "FILTER"
    for match in result["matches"]:
        assert match["key_fields"]["annual_fee"] == 0


def test_bonus_for_groceries_returns_grocery_card(retriever: RAGRetriever):
    result = retriever.retrieve("Which card has a strong grocery bonus?", top_k=3)
    assert any("grocer" in (match["key_fields"]["rewards"] or "").lower() for match in result["matches"])


def test_compare_intent_returns_requested_cards(retriever: RAGRetriever):
    result = retriever.retrieve(
        "Compare Campus Saver Student vs Travel Lite Student",
        top_k=5,
    )
    names = {match["card_name"] for match in result["matches"][:2]}
    assert "Campus Saver Student" in names
    assert "Travel Lite Student" in names
