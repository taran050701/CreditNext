import os
import pickle
from pathlib import Path
from typing import List, Sequence

import faiss  # type: ignore
import numpy as np
from sentence_transformers import SentenceTransformer


DEFAULT_MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2"
DATA_DIR = Path(__file__).resolve().parent.parent / "data"
INDEX_PATH = DATA_DIR / "index.faiss"
META_PATH = DATA_DIR / "meta.pkl"

_MODEL: SentenceTransformer | None = None


def get_model_name() -> str:
    """Return the model name, falling back to default."""
    return os.environ.get("MODEL_NAME", DEFAULT_MODEL_NAME)


def load_model() -> SentenceTransformer:
    """Load the sentence transformer model once."""
    global _MODEL
    if _MODEL is None:
        _MODEL = SentenceTransformer(get_model_name())
    return _MODEL


def encode_texts(texts: Sequence[str], batch_size: int = 16) -> np.ndarray:
    """Encode texts into normalized embeddings."""
    if not texts:
        raise ValueError("No texts provided for embedding.")

    model = load_model()
    embeddings = model.encode(
        list(texts),
        batch_size=batch_size,
        convert_to_numpy=True,
        show_progress_bar=len(texts) > 10,
    )
    embeddings = embeddings.astype("float32")
    faiss.normalize_L2(embeddings)
    return embeddings


def build_index(embeddings: np.ndarray) -> faiss.IndexFlatIP:
    """Create an inner product FAISS index for the embeddings."""
    if embeddings.ndim != 2:
        raise ValueError("Embeddings must be a 2D array.")
    dim = embeddings.shape[1]
    index = faiss.IndexFlatIP(dim)
    index.add(embeddings)
    return index


def persist_artifacts(
    index: faiss.Index,
    cards: List[dict],
    doc_texts: List[str],
    embeddings: np.ndarray,
) -> None:
    """Persist the index and associated metadata."""
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    faiss.write_index(index, str(INDEX_PATH))

    payload = {
        "cards": cards,
        "doc_texts": doc_texts,
        "embeddings": embeddings,
    }
    with META_PATH.open("wb") as meta_file:
        pickle.dump(payload, meta_file)


def load_metadata() -> dict:
    """Load metadata saved during ingestion."""
    if not META_PATH.exists():
        raise FileNotFoundError(f"Metadata not found at {META_PATH}")
    with META_PATH.open("rb") as meta_file:
        return pickle.load(meta_file)


def load_index() -> faiss.Index:
    """Load the persisted FAISS index."""
    if not INDEX_PATH.exists():
        raise FileNotFoundError(f"FAISS index not found at {INDEX_PATH}")
    return faiss.read_index(str(INDEX_PATH))
