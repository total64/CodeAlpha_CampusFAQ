from dataclasses import dataclass

import numpy as np
from scipy.sparse import csr_matrix
from sklearn.metrics.pairwise import cosine_similarity


@dataclass(frozen=True)
class RankedCandidate:
    index: int
    score: float


def compute_cosine_scores(query_vector: csr_matrix, faq_matrix: csr_matrix) -> np.ndarray:
    """Compute cosine similarity safely, returning zeros for all-zero query vectors."""
    if faq_matrix.shape[0] == 0:
        return np.array([], dtype=float)
    if query_vector.nnz == 0:
        return np.zeros(faq_matrix.shape[0], dtype=float)

    scores = cosine_similarity(query_vector, faq_matrix).ravel()
    # Clamp numerical edge values like 1.0000000000000002 or -1e-17
    return np.clip(scores, 0.0, 1.0)


def rank_candidates(query_vector: csr_matrix, faq_matrix: csr_matrix) -> list[RankedCandidate]:
    """Return FAQ indices and cosine similarity scores sorted descending."""
    scores = compute_cosine_scores(query_vector, faq_matrix)
    if scores.size == 0:
        return []

    # Negate scores with mergesort for deterministic descending order on ties
    sorted_indices = np.argsort(-scores, kind="mergesort")
    return [RankedCandidate(index=int(idx), score=float(scores[idx])) for idx in sorted_indices]
