from pathlib import Path

from app.services.chatbot import FAQChatbotService
from app.services.faq_loader import FAQRecord
from app.services.preprocessing import PreprocessingConfig
from app.services.similarity import compute_cosine_scores, rank_candidates
from app.services.vectorizer import FAQVectorizer


REAL_FAQS_PATH = Path(__file__).resolve().parents[1] / "app" / "data" / "faqs.json"


def test_vectorizer_fits_once_and_transforms_queries() -> None:
    vec = FAQVectorizer(mode="word")
    faq_matrix = vec.fit_transform_faqs(["apply undergraduate admission", "request official transcript"])
    assert vec.is_fitted
    assert faq_matrix.shape[0] == 2

    query_vec = vec.transform_query("official transcript")
    assert query_vec.shape[1] == faq_matrix.shape[1]

    scores = compute_cosine_scores(query_vec, faq_matrix)
    assert scores[1] > scores[0]


def test_zero_vector_handled_safely() -> None:
    vec = FAQVectorizer(mode="word")
    faq_matrix = vec.fit_transform_faqs(["tuition payment installment", "library opening hours"])
    zero_query = vec.transform_query("")
    assert zero_query.nnz == 0

    ranked = rank_candidates(zero_query, faq_matrix)
    assert len(ranked) == 2
    assert all(candidate.score == 0.0 for candidate in ranked)


def test_chatbot_matches_relevant_faq() -> None:
    service = FAQChatbotService.from_json(
        REAL_FAQS_PATH,
        threshold=0.30,
        preprocessing_config=PreprocessingConfig(reduction_method="lemmatize", keep_question_words=True),
        vectorizer_mode="hybrid",
    )
    response = service.answer_question("How do I request an official academic transcript?")
    assert response.matched is True
    assert response.status == "matched"
    assert response.matched_faq_id == "transcripts_001"
    assert "Registrar Transcript Portal" in response.answer
    assert 0.0 < response.similarity_score <= 1.0
    assert response.suggestions == []


def test_chatbot_fallback_for_out_of_domain_and_oov() -> None:
    service = FAQChatbotService.from_json(REAL_FAQS_PATH, threshold=0.25, vectorizer_mode="word")
    response = service.answer_question("Can you analyze the bitcoin cryptocurrency blockchain trend?")
    assert response.matched is False
    assert response.status == "fallback"
    assert response.matched_faq_id is None
    assert len(response.suggestions) == 3


def test_chatbot_handles_empty_and_stopwords_only_input() -> None:
    faqs = [
        FAQRecord("a1", "Admissions", "How to apply for admission?", "Apply online via the admissions portal."),
        FAQRecord("a2", "Fees & Payments", "What payment methods are accepted?", "Card or bank transfer."),
        FAQRecord("a3", "Examinations", "Where is the final exam schedule?", "Published on the student portal."),
    ]
    service = FAQChatbotService(faqs=faqs, threshold=0.25, vectorizer_mode="word")

    empty_resp = service.answer_question("   ")
    assert empty_resp.status == "empty_input"
    assert empty_resp.matched is False
    assert empty_resp.similarity_score == 0.0

    stopword_only = service.answer_question("the and of in ???")
    assert stopword_only.status == "fallback"
    assert stopword_only.matched is False
    assert stopword_only.similarity_score == 0.0
    assert len(stopword_only.suggestions) == 3
