from dataclasses import dataclass
import json
from pathlib import Path

from app.services.chatbot import FAQChatbotService
from app.services.faq_loader import load_faqs
from app.services.preprocessing import PreprocessingConfig
from app.services.vectorizer import VectorizerMode


@dataclass(frozen=True)
class EvalQuestion:
    id: str
    split: str
    group: str
    question: str
    expected_faq_id: str | None


@dataclass(frozen=True)
class EvaluationMetrics:
    total_questions: int
    in_scope_count: int
    out_of_scope_count: int
    top1_accuracy: float
    top1_accepted_accuracy: float
    top3_accuracy: float
    false_match_rate: float
    correct_fallback_rate: float
    group_top1_accuracy: dict[str, float]


def load_eval_questions(file_path: Path | str, split: str | None = None) -> list[EvalQuestion]:
    data = json.loads(Path(file_path).read_text(encoding="utf-8"))
    items = [
        EvalQuestion(
            id=row["id"],
            split=row["split"],
            group=row["group"],
            question=row["question"],
            expected_faq_id=row["expected_faq_id"],
        )
        for row in data
    ]
    if split is not None:
        return [item for item in items if item.split == split]
    return items


def evaluate_chatbot(service: FAQChatbotService, questions: list[EvalQuestion]) -> EvaluationMetrics:
    in_scope = [q for q in questions if q.expected_faq_id is not None]
    out_of_scope = [q for q in questions if q.expected_faq_id is None]

    top1_hits = 0
    top1_accepted_hits = 0
    top3_hits = 0
    group_totals: dict[str, int] = {}
    group_hits: dict[str, int] = {}

    for item in in_scope:
        ranked = service.rank_question(item.question)
        top_ids = [service.faqs[candidate.index].id for candidate in ranked[:3]]
        top1_id = top_ids[0] if top_ids else None
        top1_score = ranked[0].score if ranked else 0.0

        group_totals[item.group] = group_totals.get(item.group, 0) + 1
        if top1_id == item.expected_faq_id:
            top1_hits += 1
            group_hits[item.group] = group_hits.get(item.group, 0) + 1
            if top1_score > 0.0 and top1_score >= service.threshold:
                top1_accepted_hits += 1

        if item.expected_faq_id in top_ids:
            top3_hits += 1

    false_matches = 0
    correct_fallbacks = 0
    for item in out_of_scope:
        response = service.answer_question(item.question)
        if response.matched:
            false_matches += 1
        else:
            correct_fallbacks += 1

    in_count = len(in_scope)
    out_count = len(out_of_scope)
    group_acc = {
        group: round(group_hits.get(group, 0) / total, 4)
        for group, total in sorted(group_totals.items())
    }

    return EvaluationMetrics(
        total_questions=len(questions),
        in_scope_count=in_count,
        out_of_scope_count=out_count,
        top1_accuracy=round(top1_hits / in_count, 4) if in_count else 0.0,
        top1_accepted_accuracy=round(top1_accepted_hits / in_count, 4) if in_count else 0.0,
        top3_accuracy=round(top3_hits / in_count, 4) if in_count else 0.0,
        false_match_rate=round(false_matches / out_count, 4) if out_count else 0.0,
        correct_fallback_rate=round(correct_fallbacks / out_count, 4) if out_count else 0.0,
        group_top1_accuracy=group_acc,
    )


def run_ablation_suite(
    faqs_path: Path | str,
    eval_path: Path | str,
) -> dict[str, object]:
    """Run preprocessing, vectorizer, and threshold selection on validation split ONLY,
    then run final single evaluation on held-out test split."""
    faqs = load_faqs(faqs_path)
    val_questions = load_eval_questions(eval_path, split="validation")
    test_questions = load_eval_questions(eval_path, split="test")

    # 1. Compare lemmatization vs stemming vs none, and keep_question_words True vs False
    preprocessing_results = []
    for reduction in ("lemmatize", "stem", "none"):
        for keep_q in (True, False):
            cfg = PreprocessingConfig(
                reduction_method=reduction,  # type: ignore[arg-type]
                keep_question_words=keep_q,
            )
            svc = FAQChatbotService(
                faqs=faqs,
                threshold=0.20,
                preprocessing_config=cfg,
                vectorizer_mode="word",
            )
            metrics = evaluate_chatbot(svc, val_questions)
            preprocessing_results.append(
                {
                    "reduction_method": reduction,
                    "keep_question_words": keep_q,
                    "top1_accuracy": metrics.top1_accuracy,
                    "top3_accuracy": metrics.top3_accuracy,
                }
            )

    best_prep = max(
        preprocessing_results,
        key=lambda r: (r["top1_accuracy"], r["top3_accuracy"], r["reduction_method"] == "lemmatize"),
    )
    chosen_prep_cfg = PreprocessingConfig(
        reduction_method=best_prep["reduction_method"],  # type: ignore[arg-type]
        keep_question_words=bool(best_prep["keep_question_words"]),
    )

    # 2. Compare word vs char vs hybrid TF-IDF on validation set
    vectorizer_results = []
    for mode in ("word", "char", "hybrid"):
        svc = FAQChatbotService(
            faqs=faqs,
            threshold=0.20,
            preprocessing_config=chosen_prep_cfg,
            vectorizer_mode=mode,  # type: ignore[arg-type]
        )
        metrics = evaluate_chatbot(svc, val_questions)
        vectorizer_results.append(
            {
                "mode": mode,
                "top1_accuracy": metrics.top1_accuracy,
                "top3_accuracy": metrics.top3_accuracy,
                "group_top1_accuracy": metrics.group_top1_accuracy,
            }
        )

    best_vec = max(
        vectorizer_results,
        key=lambda r: (r["top1_accuracy"], r["top3_accuracy"], r["mode"] == "hybrid"),
    )
    chosen_mode: VectorizerMode = best_vec["mode"]  # type: ignore[assignment]

    # 3. Threshold sweep on validation set
    threshold_results = []
    for t_int in range(10, 41, 2):
        threshold = round(t_int / 100.0, 2)
        svc = FAQChatbotService(
            faqs=faqs,
            threshold=threshold,
            preprocessing_config=chosen_prep_cfg,
            vectorizer_mode=chosen_mode,
        )
        metrics = evaluate_chatbot(svc, val_questions)
        # Balanced objective: maximize accepted top-1 accuracy while keeping false matches low
        score_obj = metrics.top1_accepted_accuracy - metrics.false_match_rate
        threshold_results.append(
            {
                "threshold": threshold,
                "top1_accepted_accuracy": metrics.top1_accepted_accuracy,
                "false_match_rate": metrics.false_match_rate,
                "correct_fallback_rate": metrics.correct_fallback_rate,
                "objective": round(score_obj, 4),
            }
        )

    best_thresh_row = max(
        threshold_results,
        key=lambda r: (r["false_match_rate"] == 0.0, r["objective"], -r["threshold"]),
    )
    chosen_threshold = float(best_thresh_row["threshold"])

    # 4. Final single run on held-out test set
    final_service = FAQChatbotService(
        faqs=faqs,
        threshold=chosen_threshold,
        preprocessing_config=chosen_prep_cfg,
        vectorizer_mode=chosen_mode,
    )
    val_final_metrics = evaluate_chatbot(final_service, val_questions)
    test_final_metrics = evaluate_chatbot(final_service, test_questions)

    # Also compare word vs char vs hybrid on test for transparent reporting?
    # Note: keep selection strictly from validation; only run final chosen model on test.
    return {
        "preprocessing_comparison_validation": preprocessing_results,
        "selected_preprocessing": {
            "reduction_method": chosen_prep_cfg.reduction_method,
            "keep_question_words": chosen_prep_cfg.keep_question_words,
        },
        "vectorizer_comparison_validation": vectorizer_results,
        "selected_vectorizer_mode": chosen_mode,
        "threshold_sweep_validation": threshold_results,
        "selected_threshold": chosen_threshold,
        "validation_final_metrics": val_final_metrics.__dict__,
        "test_final_metrics": test_final_metrics.__dict__,
    }
