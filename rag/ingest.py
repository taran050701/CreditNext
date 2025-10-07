import json
import sys
from pathlib import Path
from typing import List, Tuple

import pandas as pd

BASE_DIR = Path(__file__).resolve().parent.parent
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

from rag.embed import build_index, encode_texts, persist_artifacts  # noqa: E402

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
CARDS_PATH = DATA_DIR / "cards.json"


def load_cards(path: Path = CARDS_PATH) -> pd.DataFrame:
    """Load the card catalog into a DataFrame."""
    if not path.exists():
        raise FileNotFoundError(f"Card dataset not found at {path}")
    with path.open() as f:
        raw = json.load(f)
    return pd.DataFrame(raw)


def format_card_text(card: dict) -> str:
    """Create a descriptive text block used for embeddings."""
    categories = ", ".join(card.get("categories", []))
    return (
        f"{card['card_name']} by {card['issuer']}. "
        f"Annual fee: ${card['annual_fee']}. "
        f"Intro APR: {card['intro_apr']}. "
        f"Regular APR: {card['regular_apr']}. "
        f"Intro bonus: {card['intro_bonus']}. "
        f"Rewards: {card['rewards']}. "
        f"Categories: {categories}. "
        f"Student eligible: {card['student_eligibility']}. "
        f"FX fee: {card['foreign_tx_fee']}. "
        f"Credit needed: {card['credit_needed']}."
    )


def build_documents(df: pd.DataFrame) -> Tuple[List[str], List[dict]]:
    """Return the document texts and associated metadata records."""
    records = df.fillna("").to_dict(orient="records")
    texts = [format_card_text(card) for card in records]
    return texts, records


def run_ingest() -> int:
    """Rebuild embeddings and FAISS index from the card dataset."""
    df = load_cards()
    texts, records = build_documents(df)
    embeddings = encode_texts(texts)
    index = build_index(embeddings)
    persist_artifacts(index, records, texts, embeddings)
    return len(records)


if __name__ == "__main__":
    total = run_ingest()
    print(f"Ingestion complete. Indexed {total} cards.")
