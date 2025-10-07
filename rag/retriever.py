from __future__ import annotations

import re
from dataclasses import dataclass
from functools import cached_property
from typing import Any, Dict, List, Optional, Sequence, Tuple

import faiss  # type: ignore
import numpy as np

from .embed import load_index, load_metadata, load_model
from .prompting import compose_answer

INTENT_COMPARE = "COMPARE"
INTENT_FILTER = "FILTER"
INTENT_FAQ = "FAQ"

CATEGORY_KEYWORDS = [
    "groceries",
    "travel",
    "gas",
    "dining",
    "online",
    "streaming",
    "utilities",
    "subscriptions",
    "bookstores",
    "transit",
    "rideshare",
    "home improvement",
]


@dataclass
class RetrievalResult:
    index: int
    score: float


class RAGRetriever:
    """RAG Orchestrator providing intent routing, filtering, and answers."""

    def __init__(self) -> None:
        self._index = None
        self._metadata: Optional[dict] = None
        self._model = None

    def refresh(self) -> None:
        """Clear cached artifacts so they can be reloaded."""
        self._index = None
        self._metadata = None
        self._model = None
        for attr in ("cards", "doc_texts", "embeddings"):
            self.__dict__.pop(attr, None)

    @cached_property
    def cards(self) -> List[dict]:
        return list(self.metadata["cards"])

    @cached_property
    def doc_texts(self) -> List[str]:
        return list(self.metadata.get("doc_texts", []))

    @cached_property
    def embeddings(self) -> np.ndarray:
        embeddings = self.metadata.get("embeddings")
        if isinstance(embeddings, np.ndarray):
            return embeddings
        return np.asarray(embeddings, dtype="float32")

    @property
    def index(self) -> faiss.Index:
        if self._index is None:
            self._index = load_index()
        return self._index

    @property
    def metadata(self) -> dict:
        if self._metadata is None:
            self._metadata = load_metadata()
        return self._metadata

    @property
    def model(self):
        if self._model is None:
            self._model = load_model()
        return self._model

    # ---------- Intent handling ----------
    def detect_intent(self, query: str) -> str:
        q = query.lower()
        if any(token in q for token in [" compare ", " vs ", " versus ", "compare "]):
            return INTENT_COMPARE
        if self._contains_filter_cues(q):
            return INTENT_FILTER
        return INTENT_FAQ

    @staticmethod
    def _contains_filter_cues(q: str) -> bool:
        cues = [
            "no annual fee",
            "annual fee under",
            "annual fee less",
            "0% intro",
            "0 percent intro",
            "student only",
            "student card",
            "filter",
            "show cards",
            "list cards",
            "no foreign transaction fee",
        ]
        if any(cue in q for cue in cues):
            return True
        return any(cat in q for cat in CATEGORY_KEYWORDS)

    # ---------- Embeddings ----------
    def embed_query(self, query: str) -> np.ndarray:
        vec = self.model.encode(
            [query],
            convert_to_numpy=True,
            show_progress_bar=False,
        ).astype("float32")
        faiss.normalize_L2(vec)
        return vec

    def search(self, query_vec: np.ndarray, top_k: int) -> List[RetrievalResult]:
        top_k = max(1, min(top_k, len(self.cards)))
        scores, indices = self.index.search(query_vec, top_k)
        results: List[RetrievalResult] = []
        for idx, score in zip(indices[0], scores[0]):
            if idx == -1:
                continue
            results.append(RetrievalResult(index=int(idx), score=float(score)))
        return results

    # ---------- Filtering ----------
    def parse_filters(self, query: str) -> Dict[str, Any]:
        q = query.lower()
        filters: Dict[str, Any] = {}
        if "no annual fee" in q or "without annual fee" in q:
            filters["annual_fee_lte"] = 0
        else:
            fee_match = re.search(
                r"annual fee (?:under|less than|<=)\s*\$?(\d+)", q, re.IGNORECASE
            )
            if fee_match:
                filters["annual_fee_lte"] = int(fee_match.group(1))

        if "student only" in q or "student card" in q:
            filters["student_only"] = True

        if "0% intro apr" in q or "0 percent intro apr" in q or "0% intro" in q:
            filters["intro_apr_0"] = True

        if "no foreign transaction fee" in q or "no fx fee" in q:
            filters["no_foreign_tx"] = True

        for cat in CATEGORY_KEYWORDS:
            if cat in q:
                filters["category"] = cat
                break

        return filters

    def filter_indices(self, filters: Dict[str, Any]) -> List[int]:
        if not filters:
            return list(range(len(self.cards)))

        indices: List[int] = []
        for idx, card in enumerate(self.cards):
            if not self._card_matches_filters(card, filters):
                continue
            indices.append(idx)
        return indices

    @staticmethod
    def _card_matches_filters(card: dict, filters: Dict[str, Any]) -> bool:
        if "annual_fee_lte" in filters and card.get("annual_fee", 0) > filters["annual_fee_lte"]:
            return False
        if filters.get("student_only") and not card.get("student_eligibility", False):
            return False
        if filters.get("intro_apr_0"):
            intro_apr = str(card.get("intro_apr", "")).lower()
            if "0%" not in intro_apr:
                return False
        if filters.get("no_foreign_tx"):
            if str(card.get("foreign_tx_fee", "")).strip() != "0%":
                return False
        if "category" in filters:
            target = filters["category"]
            categories = [c.lower() for c in card.get("categories", [])]
            if target not in categories:
                return False
        return True

    def filtered_search(
        self, query_vec: np.ndarray, candidate_indices: Sequence[int], top_k: int
    ) -> List[RetrievalResult]:
        if not candidate_indices:
            return []
        subset = self.embeddings[candidate_indices]
        temp_index = faiss.IndexFlatIP(subset.shape[1])
        temp_index.add(subset)
        k = min(top_k, len(candidate_indices))
        scores, offsets = temp_index.search(query_vec, k)
        results: List[RetrievalResult] = []
        for offset, score in zip(offsets[0], scores[0]):
            if offset == -1:
                continue
            actual_idx = int(candidate_indices[int(offset)])
            results.append(RetrievalResult(index=actual_idx, score=float(score)))
        return results

    # ---------- Compare helpers ----------
    def extract_compare_indices(self, query: str) -> List[int]:
        q = query.lower()
        matches: List[int] = []
        for idx, card in enumerate(self.cards):
            name = card["card_name"].lower()
            if name in q:
                matches.append(idx)
        if len(matches) >= 2:
            return matches[:2]

        # Attempt to split on vs/compare to capture tokens.
        split_tokens = re.split(r"vs\.?|versus|compare", q)
        candidates = [token.strip() for token in split_tokens if token.strip()]
        if len(candidates) >= 2:
            inferred = self._match_partial_names(candidates[:2])
            if inferred:
                matches = inferred

        return matches[:2]

    def _match_partial_names(self, tokens: Sequence[str]) -> List[int]:
        results: List[int] = []
        for token in tokens:
            best_idx = None
            best_score = 0
            token_words = set(token.split())
            for idx, card in enumerate(self.cards):
                name_words = set(card["card_name"].lower().split())
                overlap = len(token_words & name_words)
                if overlap > best_score:
                    best_score = overlap
                    best_idx = idx
            if best_idx is not None and best_idx not in results:
                results.append(best_idx)
        return results

    # ---------- Match serialization ----------
    def build_match_payload(self, result: RetrievalResult) -> dict:
        card = self.cards[result.index]
        key_fields = {
            "annual_fee": card.get("annual_fee"),
            "intro_apr": card.get("intro_apr"),
            "intro_bonus": card.get("intro_bonus"),
            "rewards": card.get("rewards"),
            "foreign_tx_fee": card.get("foreign_tx_fee"),
            "credit_needed": card.get("credit_needed"),
        }
        return {
            "id": card.get("id"),
            "card_name": card.get("card_name"),
            "score": round(float(result.score), 4),
            "key_fields": key_fields,
        }

    # ---------- Public API ----------
    def retrieve(self, query: str, top_k: int = 5) -> dict:
        query_vec = self.embed_query(query)
        intent = self.detect_intent(query)

        if intent == INTENT_COMPARE:
            primary_indices = self.extract_compare_indices(query)
            vector_results = self.search(query_vec, max(top_k, 5))
            all_indices = [res.index for res in vector_results]
            for idx in primary_indices:
                if idx not in all_indices:
                    all_indices.insert(0, idx)
            # Ensure at least two cards for comparison by falling back to vector search.
            if len(primary_indices) < 2:
                primary_indices = []
                for res in vector_results:
                    if res.index not in primary_indices:
                        primary_indices.append(res.index)
                    if len(primary_indices) == 2:
                        break

            primary_results = [
                RetrievalResult(index=idx, score=1.0) for idx in primary_indices[:2]
            ]
            matches = [self.build_match_payload(res) for res in vector_results]
            answer = compose_answer(
                intent=intent,
                query=query,
                matches=[self.build_match_payload(res) for res in primary_results],
            )
            sources = [
                {
                    "id": self.cards[idx].get("id"),
                    "card_name": self.cards[idx].get("card_name"),
                }
                for idx in primary_indices[:2]
            ]
            return {
                "answer": answer,
                "intent": intent,
                "sources": sources,
                "matches": matches,
            }

        filters = self.parse_filters(query) if intent == INTENT_FILTER else {}

        if intent == INTENT_FILTER and filters:
            candidate_indices = self.filter_indices(filters)
            results = self.filtered_search(query_vec, candidate_indices, top_k)
        else:
            results = self.search(query_vec, top_k)

        matches = [self.build_match_payload(res) for res in results]
        answer = compose_answer(intent=intent, query=query, matches=matches)
        sources = [
            {"id": match["id"], "card_name": match["card_name"]} for match in matches
        ]
        return {
            "answer": answer,
            "intent": intent,
            "sources": sources,
            "matches": matches,
        }


retriever = RAGRetriever()


def get_retriever() -> RAGRetriever:
    return retriever
