from dataclasses import dataclass
import json
from pathlib import Path
import re


ALLOWED_CATEGORIES: tuple[str, ...] = (
    "Admissions",
    "Registration & Enrollment",
    "Academic Programs",
    "Fees & Payments",
    "Examinations",
    "Academic Calendar",
    "Student Services",
    "Graduation",
    "Transcripts & Records",
    "Campus Facilities",
)

REQUIRED_FIELDS: tuple[str, ...] = ("id", "category", "question", "answer")


class FAQValidationError(ValueError):
    """Raised when the FAQ JSON dataset is missing, malformed, or fails validation."""


@dataclass(frozen=True)
class FAQRecord:
    id: str
    category: str
    question: str
    answer: str


def normalize_question_key(text: str) -> str:
    """Normalize a question string for duplicate detection."""
    cleaned = re.sub(r"[^\w\s]", " ", text.lower())
    return re.sub(r"\s+", " ", cleaned).strip()


def load_faqs(
    file_path: Path | str,
    allowed_categories: tuple[str, ...] = ALLOWED_CATEGORIES,
) -> list[FAQRecord]:
    """Load and validate FAQ records from a JSON file."""
    path = Path(file_path)
    if not path.exists() or not path.is_file():
        raise FAQValidationError(f"FAQ dataset file not found: {path}")

    try:
        raw_text = path.read_text(encoding="utf-8")
        data = json.loads(raw_text)
    except (OSError, UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise FAQValidationError(f"Invalid FAQ JSON file '{path}': {exc}") from exc

    if not isinstance(data, list) or len(data) == 0:
        raise FAQValidationError("FAQ dataset must be a non-empty JSON list.")

    allowed_set = set(allowed_categories)
    seen_ids: set[str] = set()
    seen_questions: set[str] = set()
    records: list[FAQRecord] = []

    for index, item in enumerate(data):
        if not isinstance(item, dict):
            raise FAQValidationError(f"FAQ entry at index {index} must be a JSON object.")

        for field in REQUIRED_FIELDS:
            if field not in item:
                raise FAQValidationError(f"FAQ entry at index {index} is missing required field '{field}'.")
            value = item[field]
            if not isinstance(value, str) or not value.strip():
                raise FAQValidationError(
                    f"FAQ entry at index {index} field '{field}' must be a non-empty string."
                )

        faq_id = item["id"].strip()
        category = item["category"].strip()
        question = item["question"].strip()
        answer = item["answer"].strip()

        if category not in allowed_set:
            raise FAQValidationError(
                f"FAQ entry '{faq_id}' has unsupported category '{category}'."
            )

        if faq_id in seen_ids:
            raise FAQValidationError(f"Duplicate FAQ id detected: '{faq_id}'.")
        seen_ids.add(faq_id)

        norm_q = normalize_question_key(question)
        if not norm_q:
            raise FAQValidationError(f"FAQ entry '{faq_id}' question becomes empty after normalization.")
        if norm_q in seen_questions:
            raise FAQValidationError(f"Duplicate normalized question detected for FAQ '{faq_id}': '{question}'.")
        seen_questions.add(norm_q)

        records.append(FAQRecord(id=faq_id, category=category, question=question, answer=answer))

    return records
