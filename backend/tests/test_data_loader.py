import json
from pathlib import Path

import pytest

from app.services.faq_loader import ALLOWED_CATEGORIES, FAQValidationError, load_faqs


REAL_FAQS_PATH = Path(__file__).resolve().parents[1] / "app" / "data" / "faqs.json"


def test_real_dataset_is_valid() -> None:
    faqs = load_faqs(REAL_FAQS_PATH)
    assert 60 <= len(faqs) <= 100
    assert {faq.category for faq in faqs}.issubset(set(ALLOWED_CATEGORIES))
    for faq in faqs:
        assert len(faq.answer) > 20
        assert "illustrative" not in faq.answer.lower()
        assert "sample" not in faq.answer.lower()


def test_missing_dataset_raises_error(tmp_path: Path) -> None:
    with pytest.raises(FAQValidationError, match="not found"):
        load_faqs(tmp_path / "does_not_exist.json")


def test_malformed_json_raises_error(tmp_path: Path) -> None:
    bad_file = tmp_path / "bad.json"
    bad_file.write_text("{not valid json", encoding="utf-8")
    with pytest.raises(FAQValidationError, match="Invalid FAQ JSON"):
        load_faqs(bad_file)


def test_duplicate_ids_rejected(tmp_path: Path) -> None:
    data = [
        {"id": "dup_1", "category": "Admissions", "question": "First question?", "answer": "Answer A"},
        {"id": "dup_1", "category": "Admissions", "question": "Second question?", "answer": "Answer B"},
    ]
    path = tmp_path / "faqs.json"
    path.write_text(json.dumps(data), encoding="utf-8")
    with pytest.raises(FAQValidationError, match="Duplicate FAQ id"):
        load_faqs(path)


def test_duplicate_normalized_questions_rejected(tmp_path: Path) -> None:
    data = [
        {"id": "q_1", "category": "Admissions", "question": "How do I apply?", "answer": "Answer A"},
        {"id": "q_2", "category": "Admissions", "question": "how do i apply", "answer": "Answer B"},
    ]
    path = tmp_path / "faqs.json"
    path.write_text(json.dumps(data), encoding="utf-8")
    with pytest.raises(FAQValidationError, match="Duplicate normalized question"):
        load_faqs(path)


def test_invalid_category_rejected(tmp_path: Path) -> None:
    data = [
        {"id": "q_1", "category": "Unknown Category", "question": "How do I apply?", "answer": "Answer A"}
    ]
    path = tmp_path / "faqs.json"
    path.write_text(json.dumps(data), encoding="utf-8")
    with pytest.raises(FAQValidationError, match="unsupported category"):
        load_faqs(path)


def test_empty_field_rejected(tmp_path: Path) -> None:
    data = [
        {"id": "q_1", "category": "Admissions", "question": "   ", "answer": "Answer A"}
    ]
    path = tmp_path / "faqs.json"
    path.write_text(json.dumps(data), encoding="utf-8")
    with pytest.raises(FAQValidationError, match="non-empty string"):
        load_faqs(path)
