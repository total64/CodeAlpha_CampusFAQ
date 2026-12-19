import type {
  CategoriesResponse,
  ChatResponse,
  FAQsListResponse,
  HealthResponse,
} from '../types/chat';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(
  /\/+$/,
  '',
);

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    let detail = `Request failed with status ${response.status}`;
    try {
      const errorBody = (await response.json()) as { detail?: string };
      if (errorBody?.detail) {
        detail = errorBody.detail;
      }
    } catch {
      // Ignore JSON parsing errors for non-JSON error responses
    }
    throw new Error(detail);
  }

  return (await response.json()) as T;
}

export function fetchHealth(): Promise<HealthResponse> {
  return requestJson<HealthResponse>('/api/health');
}

export function fetchCategories(): Promise<CategoriesResponse> {
  return requestJson<CategoriesResponse>('/api/categories');
}

export function fetchFaqs(category?: string): Promise<FAQsListResponse> {
  const query = category ? `?category=${encodeURIComponent(category)}` : '';
  return requestJson<FAQsListResponse>(`/api/faqs${query}`);
}

export function sendChatQuestion(question: string): Promise<ChatResponse> {
  return requestJson<ChatResponse>('/api/chat', {
    method: 'POST',
    body: JSON.stringify({ question }),
  });
}
