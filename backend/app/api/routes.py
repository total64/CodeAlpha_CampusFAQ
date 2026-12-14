from fastapi import APIRouter, Depends, HTTPException, Query, Request, status

from app.core.config import Settings
from app.schemas.chat import (
    CategoriesResponse,
    CategorySummary,
    ChatRequest,
    ChatResponse,
    FAQListItem,
    FAQsListResponse,
    HealthResponse,
    SuggestionItem,
)
from app.services.chatbot import FAQChatbotService


router = APIRouter(prefix="/api", tags=["CampusFAQ"])


def get_chatbot_service(request: Request) -> FAQChatbotService:
    service = getattr(request.app.state, "chatbot_service", None)
    if service is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="FAQ chatbot service is not initialized.",
        )
    return service


def get_app_settings(request: Request) -> Settings:
    return request.app.state.settings


@router.get("/health", response_model=HealthResponse)
def health_check(
    service: FAQChatbotService = Depends(get_chatbot_service),
    app_settings: Settings = Depends(get_app_settings),
) -> HealthResponse:
    categories = service.get_category_counts()
    return HealthResponse(
        status="ok",
        app_name=app_settings.app_name,
        version=app_settings.app_version,
        faq_count=len(service.faqs),
        categories_count=len(categories),
        similarity_threshold=service.threshold,
    )


@router.get("/categories", response_model=CategoriesResponse)
def list_categories(
    service: FAQChatbotService = Depends(get_chatbot_service),
) -> CategoriesResponse:
    counts = service.get_category_counts()
    return CategoriesResponse(
        categories=[CategorySummary(category=cat, count=count) for cat, count in counts],
        total_faqs=len(service.faqs),
    )


@router.get("/faqs", response_model=FAQsListResponse)
def list_faqs(
    category: str | None = Query(default=None, description="Optional category filter"),
    service: FAQChatbotService = Depends(get_chatbot_service),
) -> FAQsListResponse:
    faqs = service.faqs
    if category is not None and category.strip():
        target = category.strip().lower()
        faqs = [faq for faq in faqs if faq.category.lower() == target]

    items = [FAQListItem(id=faq.id, category=faq.category, question=faq.question) for faq in faqs]
    return FAQsListResponse(faqs=items, total=len(items))


@router.post("/chat", response_model=ChatResponse)
def chat_endpoint(
    payload: ChatRequest,
    service: FAQChatbotService = Depends(get_chatbot_service),
    app_settings: Settings = Depends(get_app_settings),
) -> ChatResponse:
    if len(payload.question) > app_settings.max_question_length:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=(
                f"Question exceeds maximum allowed length of "
                f"{app_settings.max_question_length} characters."
            ),
        )

    result = service.answer_question(payload.question)
    return ChatResponse(
        question=result.question,
        answer=result.answer,
        matched_faq_id=result.matched_faq_id,
        matched_question=result.matched_question,
        category=result.category,
        similarity_score=result.similarity_score,
        matched=result.matched,
        status=result.status,
        suggestions=[
            SuggestionItem(
                id=s.id,
                category=s.category,
                question=s.question,
                similarity_score=s.similarity_score,
            )
            for s in result.suggestions
        ],
    )
