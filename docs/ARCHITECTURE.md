# CampusFAQ Architecture

## High-Level Layers

CampusFAQ separates data validation, NLP retrieval, HTTP API transport, and the frontend chat UI into distinct layers:

1. **FAQ Dataset Layer (`backend/app/data/faqs.json`, `backend/app/services/faq_loader.py`)**
   - Stores 75 university FAQs across 10 academic and student-service categories.
   - Validates JSON structure, required fields (`id`, `category`, `question`, `answer`), unique IDs, allowed categories, and duplicate normalized questions at startup.

2. **Framework-Independent NLP Engine (`backend/app/services/`)**
   - `preprocessing.py`: Deterministic NLTK pipeline (`word_tokenize`, contraction/hyphen normalization, punctuation cleanup, stop-word filtering with configurable question-word retention, and lemmatization/stemming).
   - `vectorizer.py`: Fits TF-IDF once at startup (`word`, `char`, or `hybrid` `FeatureUnion`) and transforms incoming queries using the exact same fitted vectorizer.
   - `similarity.py`: Computes cosine similarity against the stored sparse FAQ matrix, explicitly returning zero scores for empty/all-zero query vectors.
   - `chatbot.py`: Orchestrates preprocessing, vectorization, ranking, threshold comparison, and top-3 fallback suggestions without importing FastAPI.

3. **FastAPI Backend Layer (`backend/app/main.py`, `backend/app/api/routes.py`, `backend/app/schemas/chat.py`, `backend/app/core/config.py`)**
   - Initializes `FAQChatbotService` once inside FastAPI's `lifespan` context.
   - Validates input payloads with Pydantic, enforces `MAX_QUESTION_LENGTH`, restricts CORS to the configured Vite origin, and shields internal errors with a controlled `500` handler.

4. **React + TypeScript Frontend (`frontend/src/`)**
   - Renders the monochrome dark/light luxury chat layout: collapsible left sidebar (`Sidebar.tsx`: brand mascot, `New Chat`, `Search FAQs`, live category filter, `System Online` indicator), top control bar (`TopBar.tsx`: sidebar toggle `Alt+B`, `Chat` | `FAQ Browser` segmented tabs, dark/light contrast toggle), full-page FAQ directory (`FaqBrowserView.tsx`), and chat stage (`ChatWindow.tsx`: welcome hero with quick prompt pills, message thread with metadata, top-3 fallback suggestions, Copy/feedback actions, quick-question picker, and Clear Chat).
   - Maintains session-only chat state in React memory (`App.tsx`) and communicates with the backend via `services/api.ts`.

## Request Flow (`POST /api/chat`)

```text
User Question
  └─> FastAPI Route (Pydantic + length check)
        └─> FAQChatbotService.answer_question()
              ├─> TextPreprocessor.preprocess()
              ├─> FAQVectorizer.transform_query()  [already fitted]
              ├─> compute_cosine_scores() + rank_candidates()
              └─> score >= SIMILARITY_THRESHOLD ?
                    ├─ Yes -> matched answer + category + similarity_score
                    └─ No  -> fallback message + top 3 closest FAQ suggestions
```

## Project Structure

```text
CampusFAQ/
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── api/routes.py
│   │   ├── core/config.py
│   │   ├── data/
│   │   │   ├── faqs.json
│   │   │   └── eval_questions.json
│   │   ├── schemas/chat.py
│   │   └── services/
│   │       ├── faq_loader.py
│   │       ├── preprocessing.py
│   │       ├── vectorizer.py
│   │       ├── similarity.py
│   │       ├── chatbot.py
│   │       └── evaluation.py
│   ├── scripts/
│   │   ├── download_nltk.py
│   │   └── run_evaluation.py
│   ├── tests/
│   ├── requirements.txt
│   ├── pytest.ini
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── services/api.ts
│   │   ├── styles/global.css
│   │   ├── types/chat.ts
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── tests/App.test.tsx
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
├── docs/
│   ├── API.md
│   ├── ARCHITECTURE.md
│   ├── NLP_EXPLANATION.md
│   └── TESTING.md
├── .gitignore
└── README.md
```
