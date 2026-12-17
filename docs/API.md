# CampusFAQ API Examples

Interactive OpenAPI documentation is automatically served by FastAPI at `/docs` when the backend server is running (`http://127.0.0.1:8000/docs`). Below are concrete request and response examples for each endpoint.

## `GET /api/health`

Response (`200 OK`):

```json
{
  "status": "ok",
  "app_name": "CampusFAQ API",
  "version": "1.0.0",
  "faq_count": 75,
  "categories_count": 10,
  "similarity_threshold": 0.22
}
```

## `GET /api/categories`

Response (`200 OK`):

```json
{
  "categories": [
    { "category": "Admissions", "count": 8 },
    { "category": "Registration & Enrollment", "count": 8 },
    { "category": "Academic Programs", "count": 7 }
  ],
  "total_faqs": 75
}
```

## `GET /api/faqs`

Optional query parameter: `?category=Admissions`

Response (`200 OK`) — exposes `id`, `category`, and `question` only (never answers):

```json
{
  "faqs": [
    {
      "id": "admissions_001",
      "category": "Admissions",
      "question": "How can I apply for undergraduate admission?"
    }
  ],
  "total": 1
}
```

## `POST /api/chat`

### Matched Question Flow

Request:

```json
{
  "question": "How do I request an official academic transcript?"
}
```

Response (`200 OK`):

```json
{
  "question": "How do I request an official academic transcript?",
  "answer": "Official sealed paper or certified electronic transcripts can be ordered through the Registrar Transcript Portal by verifying your identity, selecting delivery destinations, and paying any standard processing fee.",
  "matched_faq_id": "transcripts_001",
  "matched_question": "How do I request an official academic transcript?",
  "category": "Transcripts & Records",
  "similarity_score": 0.9124,
  "matched": true,
  "status": "matched",
  "suggestions": []
}
```

### Out-of-Domain Fallback Flow

Request:

```json
{
  "question": "Can you analyze the bitcoin market trend for this week?"
}
```

Response (`200 OK`):

```json
{
  "question": "Can you analyze the bitcoin market trend for this week?",
  "answer": "I could not find a reliable match in the CampusFAQ knowledge base for that question. Please try rephrasing your question or choose one of the closest related topics below.",
  "matched_faq_id": null,
  "matched_question": null,
  "category": null,
  "similarity_score": 0.0312,
  "matched": false,
  "status": "fallback",
  "suggestions": [
    {
      "id": "calendar_001",
      "category": "Academic Calendar",
      "question": "When does the Fall and Spring academic semester usually begin?",
      "similarity_score": 0.0312
    }
  ]
}
```

### Validation Error (Overlong Input)

Request (`question` length > `MAX_QUESTION_LENGTH`, default `300`):

Response (`422 Unprocessable Entity`):

```json
{
  "detail": "Question exceeds maximum allowed length of 300 characters."
}
```
