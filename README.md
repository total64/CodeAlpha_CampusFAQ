# CampusFAQ

A retrieval-based **University & Student Services FAQ Chatbot** built with FastAPI, NLTK, scikit-learn, React, TypeScript, and Vite. CampusFAQ uses text preprocessing, a single-fit TF-IDF vectorizer, and cosine similarity to match student questions to validated university FAQs—or safely fall back with top-3 related suggestions.

![CampusFAQ UI Screenshot](docs/screenshots/campusfaq-ui.png)

## Features

- **Explainable Retrieval NLP Engine**: Independent of FastAPI; combines NLTK preprocessing (tokenization, contraction/hyphen normalization, punctuation cleanup, stop-word filtering with question-word retention, lemmatization), hybrid word + character n-gram TF-IDF, and cosine similarity.
- **Safe Fallback & Edge-Case Handling**: Safely handles empty inputs, stop-word-only queries, out-of-vocabulary terms, and all-zero vectors; returns a fallback response with the top 3 closest FAQ questions below threshold `0.30`.
- **Validated Dataset**: 75 distinct FAQs across 10 university categories with strict startup validation rejecting missing fields, unsupported categories, duplicate IDs, and duplicate normalized questions.
- **FastAPI REST API**: Typed Pydantic schemas, input length validation, restricted CORS, controlled error handling, and interactive Swagger docs at `/docs`.
- **Monochrome Luxury Chat UI (Dark & Light Contrast)**: Built with React, TypeScript, and Vite featuring a collapsible sidebar (`Alt+B`), top-bar `Chat` / `FAQ Browser` segmented switcher, `New Chat`, searchable `All University FAQs` browser, category filtering, Dark/Light contrast toggle, welcome hero with quick prompts, typing indicator, auto-scroll, Copy/feedback actions, Clear Chat, and session-only history.

## Tech Stack

- **Backend & NLP**: Python 3.11+, FastAPI, Uvicorn, Pydantic, NLTK, scikit-learn, NumPy, pytest
- **Frontend**: React 18, TypeScript, Vite, Lucide Icons, Vitest, React Testing Library
- **Storage**: Local JSON (`backend/app/data/faqs.json`), no database or external LLM/API

## Windows PowerShell Setup & Run

### 1. Backend Setup

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
python scripts\download_nltk.py
```

Start the FastAPI server:

```powershell
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 2. Frontend Setup

Open a second PowerShell terminal in the project root:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Open `http://localhost:5173` in your browser (or `http://127.0.0.1:8000/docs` for Swagger API docs).

### 3. Run Tests & Evaluation

```powershell
# Backend unit + API tests (from backend/)
.\.venv\Scripts\python.exe -m pytest -v

# NLP ablation & held-out evaluation (from backend/)
.\.venv\Scripts\python.exe scripts\run_evaluation.py

# Frontend tests & production build (from frontend/)
npm test
npm run build
```

## API Overview

| Method & Path | Description |
| :--- | :--- |
| `GET /api/health` | Service status, loaded FAQ count, category count, and threshold |
| `GET /api/categories` | All 10 FAQ categories and their counts |
| `GET /api/faqs` | Lists FAQ `id`, `category`, and `question` (answers omitted; optional `?category=` filter) |
| `POST /api/chat` | Matches user `question` or returns fallback with up to 3 suggestions |

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — System layers, request flow, and folder structure
- [docs/NLP_EXPLANATION.md](docs/NLP_EXPLANATION.md) — Plain-language breakdown of preprocessing, TF-IDF, cosine similarity, and threshold fallback
- [docs/API.md](docs/API.md) — Request and response JSON examples
- [docs/TESTING.md](docs/TESTING.md) — Real test outputs, validation ablation tables, held-out test metrics, and limitations
