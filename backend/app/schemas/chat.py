from typing import Literal, Optional
from pydantic import BaseModel, Field, field_validator


class HealthResponse(BaseModel):
    status: Literal["ok"] = "ok"
    app_name: str
    version: str
    faq_count: int
    categories_count: int
    similarity_threshold: float


class CategorySummary(BaseModel):
    category: str
    count: int


class CategoriesResponse(BaseModel):
    categories: list[CategorySummary]
    total_faqs: int


class FAQListItem(BaseModel):
    id: str
    category: str
    question: str


class FAQsListResponse(BaseModel):
    faqs: list[FAQListItem]
    total: int


class ChatRequest(BaseModel):
    question: str = Field(..., description="Student question in natural language")

    @field_validator("question")
    @classmethod
    def validate_question_not_excessive(cls, value: str) -> str:
        if not isinstance(value, str):
            raise ValueError("Question must be a string.")
        return value


class SuggestionItem(BaseModel):
    id: str
    category: str
    question: str
    similarity_score: float = Field(..., ge=0.0, le=1.0)


class ChatResponse(BaseModel):
    question: str
    answer: str
    matched_faq_id: Optional[str] = None
    matched_question: Optional[str] = None
    category: Optional[str] = None
    similarity_score: float = Field(..., ge=0.0, le=1.0, description="Cosine similarity score (not a probability)")
    matched: bool
    status: Literal["matched", "fallback", "empty_input"]
    suggestions: list[SuggestionItem] = Field(default_factory=list)
