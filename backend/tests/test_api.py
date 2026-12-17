from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app


def _build_test_client() -> TestClient:
    cfg = Settings(
        faq_data_path="app/data/faqs.json",
        similarity_threshold=0.30,
        max_question_length=120,
    )
    app = create_app(cfg)
    return TestClient(app)


def test_health_endpoint() -> None:
    with _build_test_client() as client:
        resp = client.get("/api/health")
        assert resp.status_code == 200
        body = resp.json()
        assert body["status"] == "ok"
        assert body["faq_count"] >= 60
        assert body["categories_count"] == 10


def test_categories_endpoint() -> None:
    with _build_test_client() as client:
        resp = client.get("/api/categories")
        assert resp.status_code == 200
        body = resp.json()
        assert body["total_faqs"] >= 60
        assert len(body["categories"]) == 10
        assert sum(item["count"] for item in body["categories"]) == body["total_faqs"]


def test_faqs_listing_hides_answers() -> None:
    with _build_test_client() as client:
        resp = client.get("/api/faqs")
        assert resp.status_code == 200
        body = resp.json()
        assert body["total"] >= 60
        first_item = body["faqs"][0]
        assert set(first_item.keys()) == {"id", "category", "question"}
        assert "answer" not in first_item


def test_chat_match_and_fallback_and_validation() -> None:
    with _build_test_client() as client:
        # 1. Valid match
        match_resp = client.post(
            "/api/chat",
            json={"question": "How do I request an official academic transcript?"},
        )
        assert match_resp.status_code == 200
        match_data = match_resp.json()
        assert match_data["matched"] is True
        assert match_data["status"] == "matched"
        assert match_data["matched_faq_id"] == "transcripts_001"
        assert "Registrar Transcript Portal" in match_data["answer"]
        assert 0.0 <= match_data["similarity_score"] <= 1.0
        assert match_data["suggestions"] == []

        # 2. Out-of-domain fallback
        fallback_resp = client.post(
            "/api/chat",
            json={"question": "Can you analyze the bitcoin market trend for this week?"},
        )
        assert fallback_resp.status_code == 200
        fallback_data = fallback_resp.json()
        assert fallback_data["matched"] is False
        assert fallback_data["status"] == "fallback"
        assert fallback_data["matched_faq_id"] is None
        assert len(fallback_data["suggestions"]) == 3

        # 3. Empty input handled safely
        empty_resp = client.post("/api/chat", json={"question": "   "})
        assert empty_resp.status_code == 200
        empty_data = empty_resp.json()
        assert empty_data["status"] == "empty_input"
        assert empty_data["matched"] is False

        # 4. Overlong question rejected with 422
        overlong_resp = client.post("/api/chat", json={"question": "x" * 121})
        assert overlong_resp.status_code == 422
        assert "maximum allowed length" in overlong_resp.json()["detail"]


def test_unhandled_exception_does_not_leak_internals() -> None:
    cfg = Settings(faq_data_path="app/data/faqs.json")
    app = create_app(cfg)

    @app.get("/api/test-boom")
    def boom() -> None:
        raise RuntimeError("secret-internal-stack-info")

    with TestClient(app, raise_server_exceptions=False) as client:
        resp = client.get("/api/test-boom")
        assert resp.status_code == 500
        assert resp.json() == {"detail": "An unexpected internal error occurred."}
        assert "secret-internal-stack-info" not in resp.text
