export interface HealthResponse {
  status: 'ok';
  app_name: string;
  version: string;
  faq_count: number;
  categories_count: number;
  similarity_threshold: number;
}

export interface CategorySummary {
  category: string;
  count: number;
}

export interface CategoriesResponse {
  categories: CategorySummary[];
  total_faqs: number;
}

export interface FAQListItem {
  id: string;
  category: string;
  question: string;
}

export interface FAQsListResponse {
  faqs: FAQListItem[];
  total: number;
}

export interface SuggestionItem {
  id: string;
  category: string;
  question: string;
  similarity_score: number;
}

export interface ChatResponse {
  question: string;
  answer: string;
  matched_faq_id: string | null;
  matched_question: string | null;
  category: string | null;
  similarity_score: number;
  matched: boolean;
  status: 'matched' | 'fallback' | 'empty_input';
  suggestions: SuggestionItem[];
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  timestamp: string;
  matched?: boolean;
  status?: ChatResponse['status'];
  category?: string | null;
  matchedQuestion?: string | null;
  similarityScore?: number;
  suggestions?: SuggestionItem[];
  feedback?: 'helpful' | 'unhelpful' | null;
  meta?: string;
}
