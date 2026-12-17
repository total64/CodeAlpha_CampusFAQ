from typing import Literal

from scipy.sparse import csr_matrix
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.pipeline import FeatureUnion


VectorizerMode = Literal["word", "char", "hybrid"]


class FAQVectorizer:
    """Fits a TF-IDF representation once on FAQs and transforms queries with the same vectorizer."""

    def __init__(self, mode: VectorizerMode = "hybrid") -> None:
        self.mode: VectorizerMode = mode
        self._vectorizer = self._build_vectorizer(mode)
        self._is_fitted = False

    @staticmethod
    def _build_vectorizer(mode: VectorizerMode):
        if mode == "word":
            return TfidfVectorizer(
                ngram_range=(1, 2),
                sublinear_tf=True,
                lowercase=False,
                token_pattern=r"(?u)\b\w+\b",
            )
        if mode == "char":
            return TfidfVectorizer(
                analyzer="char_wb",
                ngram_range=(3, 5),
                sublinear_tf=True,
                lowercase=False,
            )
        if mode == "hybrid":
            return FeatureUnion(
                transformer_list=[
                    (
                        "word",
                        TfidfVectorizer(
                            ngram_range=(1, 2),
                            sublinear_tf=True,
                            lowercase=False,
                            token_pattern=r"(?u)\b\w+\b",
                        ),
                    ),
                    (
                        "char",
                        TfidfVectorizer(
                            analyzer="char_wb",
                            ngram_range=(3, 5),
                            sublinear_tf=True,
                            lowercase=False,
                        ),
                    ),
                ],
                transformer_weights={"word": 0.7, "char": 0.3},
            )
        raise ValueError(f"Unsupported vectorizer mode: {mode}")

    @property
    def is_fitted(self) -> bool:
        return self._is_fitted

    def fit_transform_faqs(self, processed_questions: list[str]) -> csr_matrix:
        """Fit TF-IDF once on preprocessed FAQ questions and return the sparse FAQ matrix."""
        if not processed_questions or all(not q.strip() for q in processed_questions):
            raise ValueError("Cannot fit TF-IDF vectorizer on an empty FAQ corpus.")
        matrix = self._vectorizer.fit_transform(processed_questions)
        self._is_fitted = True
        return csr_matrix(matrix)

    def transform_query(self, processed_query: str) -> csr_matrix:
        """Transform a single preprocessed query using the already fitted vectorizer."""
        if not self._is_fitted:
            raise RuntimeError("FAQVectorizer must be fitted before transforming queries.")
        if not processed_query.strip():
            # Return an explicit all-zero sparse row matching the fitted feature dimension
            if hasattr(self._vectorizer, "get_feature_names_out"):
                n_features = len(self._vectorizer.get_feature_names_out())
            else:
                n_features = sum(
                    len(t.get_feature_names_out()) for _, t in self._vectorizer.transformer_list
                )
            return csr_matrix((1, n_features), dtype=float)
        return csr_matrix(self._vectorizer.transform([processed_query]))
