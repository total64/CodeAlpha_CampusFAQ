# Testing & Evaluation Report

All numbers and command results below were measured directly by running the project's test suites, evaluation scripts, and live servers.

## 1. Test Strategy

- **Backend Unit & API Tests (`pytest`)**: Validates dataset schema/duplicate rejection, NLTK preprocessing edge cases, single-fit TF-IDF transformation, zero-vector safety, cosine ranking, fallback suggestions, input length limits, and controlled `500` error responses.
- **Frontend Component Tests (`Vitest` + `React Testing Library`)**: Validates welcome hero rendering, disabled empty send state, question submission with `TF-IDF cosine match` typing indicator, matched answer rendering, fallback suggestions, `Chat` / `FAQ Browser` tab switching, Dark/Light contrast toggle, API error banner, and Clear Chat reset.
- **NLP Ablation & Held-Out Evaluation (`backend/app/data/eval_questions.json`)**: 44 questions independent of canonical FAQ strings, split evenly into **22 validation** and **22 held-out test** questions across five groups (`same_wording`, `paraphrased`, `misspelled`, `incomplete`, `out_of_domain`). Preprocessing, vectorizer mode, and threshold (`0.30`) were selected strictly on the validation split; the test split was evaluated once after configuration selection.
- **Live Full-Stack Integration**: Verified both local servers (`uvicorn` on port `8000` and `vite` on port `5173`) via PowerShell `Invoke-RestMethod` and live Chromium browser interaction.

## 2. Automated Test Results

### Backend (`pytest`)

Command:
```powershell
Set-Location backend
.\.venv\Scripts\python.exe -m pytest -v
```

Result: **21 passed in 6.28s** (`test_api.py`: 5, `test_data_loader.py`: 7, `test_nlp_engine.py`: 5, `test_preprocessing.py`: 4).

```text
tests/test_api.py::test_health_endpoint PASSED                           [  4%]
tests/test_api.py::test_categories_endpoint PASSED                       [  9%]
tests/test_api.py::test_faqs_listing_hides_answers PASSED                [ 14%]
tests/test_api.py::test_chat_match_and_fallback_and_validation PASSED    [ 19%]
tests/test_api.py::test_unhandled_exception_does_not_leak_internals PASSED [ 23%]
tests/test_data_loader.py::test_real_dataset_is_valid PASSED                [ 28%]
tests/test_data_loader.py::test_missing_dataset_raises_error PASSED      [ 33%]
tests/test_data_loader.py::test_malformed_json_raises_error PASSED       [ 38%]
tests/test_data_loader.py::test_duplicate_ids_rejected PASSED            [ 42%]
tests/test_data_loader.py::test_duplicate_normalized_questions_rejected PASSED [ 47%]
tests/test_data_loader.py::test_invalid_category_rejected PASSED         [ 52%]
tests/test_data_loader.py::test_empty_field_rejected PASSED              [ 57%]
tests/test_nlp_engine.py::test_vectorizer_fits_once_and_transforms_queries PASSED [ 61%]
tests/test_nlp_engine.py::test_zero_vector_handled_safely PASSED         [ 66%]
tests/test_nlp_engine.py::test_chatbot_matches_relevant_faq PASSED       [ 71%]
tests/test_nlp_engine.py::test_chatbot_fallback_for_out_of_domain_and_oov PASSED [ 76%]
tests/test_nlp_engine.py::test_chatbot_handles_empty_and_stopwords_only_input PASSED [ 80%]
tests/test_preprocessing.py::test_preprocessing_normalizes_and_cleans_punctuation PASSED [ 85%]
tests/test_preprocessing.py::test_preprocessing_empty_and_punctuation_only PASSED [ 90%]
tests/test_preprocessing.py::test_question_word_toggle PASSED            [ 95%]
tests/test_preprocessing.py::test_stemming_vs_lemmatization_produces_reduced_tokens PASSED [100%]
======================== 21 passed, 1 warning in 6.28s ========================
```

### Frontend (`Vitest` & Production Build)

Command:
```powershell
Set-Location frontend
npm test
npm run build
```

Result: **4 passed** in `tests/App.test.tsx`, plus clean `tsc -b && vite build`.

## 3. NLP Evaluation & Ablation Results

Command:
```powershell
Set-Location backend
.\.venv\Scripts\python.exe scripts\run_evaluation.py
```

### Preprocessing Comparison (Validation Split, Word TF-IDF)

| Reduction Method | Keep Question Words | Top-1 Accuracy | Top-3 Accuracy |
| :--- | :--- | :---: | :---: |
| `lemmatize` | `true` | **0.8235** | **0.8824** |
| `lemmatize` | `false` | 0.7059 | 0.7647 |
| `stem` | `true` | 0.8235 | 0.8824 |
| `stem` | `false` | 0.7059 | 0.7647 |
| `none` | `true` | 0.8235 | 0.8824 |
| `none` | `false` | 0.7059 | 0.7647 |

### Vectorizer Comparison (Validation Split)

| Mode | Top-1 Accuracy | Top-3 Accuracy | Same Wording | Incomplete | Misspelled | Paraphrased |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `word` ((1,2)-grams) | 0.8235 | 0.8824 | 1.00 | 1.00 | 0.75 | 0.60 |
| `char` (`char_wb` 3-5) | 0.8235 | 0.8824 | 1.00 | 1.00 | 1.00 | 0.40 |
| **`hybrid` (0.7 word + 0.3 char)** | **0.8824** | **0.8824** | **1.00** | **1.00** | **1.00** | **0.60** |

### Threshold Selection (Validation Split, Hybrid Mode)

| Threshold | Accepted Top-1 Accuracy | False-Match Rate (OOD) | Correct-Fallback Rate (OOD) |
| :---: | :---: | :---: | :---: |
| `0.20` | 0.8824 | 0.80 | 0.20 |
| `0.22` | 0.8235 | 0.60 | 0.40 |
| `0.26` | 0.8235 | 0.20 | 0.80 |
| **`0.30` (selected)** | **0.7059** | **0.00** | **1.00** |
| `0.36` | 0.6471 | 0.00 | 1.00 |

### Final Held-Out Test Split Results (`threshold = 0.30`, `hybrid`, `lemmatize`, `keep_question_words = true`)

| Metric | Validation (22 Qs) | Held-Out Test (22 Qs) |
| :--- | :---: | :---: |
| In-scope Top-1 Retrieval Accuracy | 0.8824 (15/17) | **0.6471** (11/17) |
| In-scope Accepted Top-1 Accuracy (`>= 0.30`) | 0.7059 (12/17) | **0.6471** (11/17) |
| In-scope Top-3 Accuracy | 0.8824 (15/17) | **0.8824** (15/17) |
| Out-of-Domain False-Match Rate | 0.0000 (0/5) | **0.0000** (0/5) |
| Out-of-Domain Correct-Fallback Rate | 1.0000 (5/5) | **1.0000** (5/5) |

Test group Top-1 breakdown: `same_wording`: `1.00`, `incomplete`: `0.75`, `misspelled`: `0.75`, `paraphrased`: `0.20`.

## 4. Live Integration Verification

- `GET /api/health`: `{"status":"ok","faq_count":75,"categories_count":10,"similarity_threshold":0.3}`
- Matched flow (`"How do I request an official academic transcript?"`): `matched: true`, `matched_faq_id: "transcripts_001"`, `similarity_score: 1.0`.
- Unsupported flow (`"Can you analyze the bitcoin market trend for this week?"`): `matched: false`, `status: "fallback"`, `similarity_score: 0.2886`, returned 3 closest FAQ suggestions.
- Verified in browser at `http://127.0.0.1:5173/` with zero console or HTTP errors.

## 5. Known Limitations

1. **Paraphrase Sensitivity (Lexical Gap)**: On the held-out test set, `paraphrased` Top-1 accuracy was `0.20` (even though overall Top-3 accuracy was `0.8824`). TF-IDF matches surface/subword overlap, so queries phrased with synonyms not present in the canonical FAQ (e.g., `"no seats left"` vs. `"required course is full"`, `"grade history"` vs. `"unofficial transcript"`) often rank 2nd/3rd or fall below threshold.
2. **Character N-gram False-Match Pressure**: Adding character n-grams fixes typos (`misspelled` improved on validation) but slightly elevates scores for unrelated inputs sharing short words (e.g., `"week"`), requiring a higher threshold (`0.30`).
3. **Threshold Sensitivity & Uncalibrated Scores**: Cosine similarity is not a calibrated probability; choosing `0.30` eliminates out-of-domain false matches (`0.00`) at the expense of rejecting some valid low-overlap queries.
4. **Session-Only UI History**: Chat history lives in browser memory for the current session and resets on reload or `Clear Chat`.
