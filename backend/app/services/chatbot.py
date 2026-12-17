from collections import Counter
from dataclasses import dataclass, field
from pathlib import Path
from typing import Literal

from app.services.faq_loader import ALLOWED_CATEGORIES, FAQRecord, load_faqs
from app.services.preprocessing import PreprocessingConfig, TextPreprocessor
from app.services.similarity import RankedCandidate, rank_candidates
from app.services.vectorizer import FAQVectorizer, VectorizerMode


FALLBACK_MESSAGE = (
    "I could not find a reliable match in the CampusFAQ knowledge base for that question. "
    "Please try rephrasing your question or choose one of the closest related topics below."
)
EMPTY_INPUT_MESSAGE = "Please enter a university-related question so I can search the FAQ knowledge base."


@dataclass(frozen=True)
class SuggestionResult:
    id: str
    category: str
    question: str
    similarity_score: float


@dataclass(frozen=True)
class ChatbotResponse:
    question: str
    answer: str
    matched_faq_id: str | None
    matched_question: str | None
    category: str | None
    similarity_score: float
    matched: bool
    status: Literal["matched", "fallback", "empty_input"]
    suggestions: list[SuggestionResult] = field(default_factory=list)


class FAQChatbotService:
    """Framework-independent NLP retrieval service for CampusFAQ."""

    def __init__(
        self,
        faqs: list[FAQRecord],
        threshold: float = 0.30,
        top_suggestions: int = 3,
        preprocessing_config: PreprocessingConfig | None = None,
        vectorizer_mode: VectorizerMode = "hybrid",
        auto_download_nltk: bool = True,
    ) -> None:
        if not faqs:
            raise ValueError("FAQChatbotService requires at least one FAQ record.")
        if not (0.0 <= threshold <= 1.0):
            raise ValueError("Similarity threshold must be between 0.0 and 1.0.")

        self.faqs = faqs
        self.threshold = threshold
        self.top_suggestions = max(1, top_suggestions)
        self.preprocessor = TextPreprocessor(
            config=preprocessing_config,
            auto_download=auto_download_nltk,
        )
        self.vectorizer = FAQVectorizer(mode=vectorizer_mode)

        processed_questions = self.preprocessor.preprocess_batch([faq.question for faq in self.faqs])
        self.faq_matrix = self.vectorizer.fit_transform_faqs(processed_questions)

    @classmethod
    def from_json(
        cls,
        file_path: Path | str,
        threshold: float = 0.30,
        top_suggestions: int = 3,
        preprocessing_config: PreprocessingConfig | None = None,
        vectorizer_mode: VectorizerMode = "hybrid",
        auto_download_nltk: bool = True,
    ) -> "FAQChatbotService":
        faqs = load_faqs(file_path)
        return cls(
            faqs=faqs,
            threshold=threshold,
            top_suggestions=top_suggestions,
            preprocessing_config=preprocessing_config,
            vectorizer_mode=vectorizer_mode,
            auto_download_nltk=auto_download_nltk,
        )

    def get_category_counts(self) -> list[tuple[str, int]]:
        counts = Counter(faq.category for faq in self.faqs)
        ordered = [(cat, counts[cat]) for cat in ALLOWED_CATEGORIES if counts[cat] > 0]
        extras = sorted((cat, count) for cat, count in counts.items() if cat not in ALLOWED_CATEGORIES)
        return ordered + extras

    def rank_question(self, question: str) -> list[RankedCandidate]:
        processed_query = self.preprocessor.preprocess(question)
        query_vector = self.vectorizer.transform_query(processed_query)
        return rank_candidates(query_vector, self.faq_matrix)

    def answer_question(self, question: str) -> ChatbotResponse:
        original_question = question if isinstance(question, str) else ""
        if not original_question.strip():
            return ChatbotResponse(
                question=original_question,
                answer=EMPTY_INPUT_MESSAGE,
                matched_faq_id=None,
                matched_question=None,
                category=None,
                similarity_score=0.0,
                matched=False,
                status="empty_input",
                suggestions=[],
            )

        ranked = self.rank_question(original_question)
        if not ranked:
            return ChatbotResponse(
                question=original_question,
                answer=FALLBACK_MESSAGE,
                matched_faq_id=None,
                matched_question=None,
                category=None,
                similarity_score=0.0,
                matched=False,
                status="fallback",
                suggestions=[],
            )

        best = ranked[0]
        best_score = round(best.score, 4)

        if best.score > 0.0 and best.score >= self.threshold:
            matched_faq = self.faqs[best.index]
            return ChatbotResponse(
                question=original_question,
                answer=matched_faq.answer,
                matched_faq_id=matched_faq.id,
                matched_question=matched_faq.question,
                category=matched_faq.category,
                similarity_score=best_score,
                matched=True,
                status="matched",
                suggestions=[],
            )

        suggestions = [
            SuggestionResult(
                id=self.faqs[candidate.index].id,
                category=self.faqs[candidate.index].category,
                question=self.faqs[candidate.index].question,
                similarity_score=round(candidate.score, 4),
            )
            for candidate in ranked[: self.top_suggestions]
        ]

        return ChatbotResponse(
            question=original_question,
            answer=FALLBACK_MESSAGE,
            matched_faq_id=None,
            matched_question=None,
            category=None,
            similarity_score=best_score,
            matched=False,
            status="fallback",
            suggestions=suggestions,
        )
