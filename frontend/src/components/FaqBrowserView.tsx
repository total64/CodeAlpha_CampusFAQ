import { useEffect, useRef } from 'react';
import { ArrowLeft, ArrowRight, Search } from 'lucide-react';
import type { CategorySummary, FAQListItem } from '../types/chat';

interface FaqBrowserViewProps {
  faqs: FAQListItem[];
  categories: CategorySummary[];
  totalFaqs: number;
  activeCategory: string | null;
  searchQuery: string;
  shouldFocusSearch: boolean;
  onSearchChange: (value: string) => void;
  onSelectCategory: (category: string | null) => void;
  onBackToChat: () => void;
  onAskFaq: (question: string) => void;
}

export function FaqBrowserView({
  faqs,
  categories,
  totalFaqs,
  activeCategory,
  searchQuery,
  shouldFocusSearch,
  onSearchChange,
  onSelectCategory,
  onBackToChat,
  onAskFaq,
}: FaqBrowserViewProps) {
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (shouldFocusSearch) {
      searchInputRef.current?.focus();
    }
  }, [shouldFocusSearch]);

  const q = searchQuery.trim().toLowerCase();
  const filteredFaqs = faqs.filter((item) => {
    const catOk = !activeCategory || item.category === activeCategory;
    const textOk =
      !q ||
      item.question.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.id.toLowerCase().includes(q);
    return catOk && textOk;
  });

  return (
    <main id="faq-browser-view" className="faq-browser-scroll">
      <div className="faq-browser-inner">
        <div className="faq-browser-header">
          <div>
            <p className="faq-browser-eyebrow">
              University FAQ Knowledge Base · {totalFaqs} Entries
            </p>
            <h1 className="faq-browser-title">All University FAQs</h1>
          </div>

          <button
            type="button"
            className="faq-back-btn"
            onClick={onBackToChat}
          >
            <ArrowLeft size={14} />
            <span>Back to Chat</span>
          </button>
        </div>

        <div className="faq-browser-toolbar">
          <div className="faq-search-box">
            <Search size={16} className="faq-search-icon" />
            <input
              ref={searchInputRef}
              id="faq-directory-search"
              type="text"
              className="faq-search-input"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Filter university FAQs by keyword, topic, or category..."
              aria-label="Filter university FAQs"
            />
            <span className="faq-count-pill">
              {filteredFaqs.length} {filteredFaqs.length === 1 ? 'entry' : 'entries'}
            </span>
          </div>

          <div className="faq-category-chips" role="group" aria-label="Filter FAQs by category">
            <button
              type="button"
              className={`faq-chip-btn ${activeCategory === null ? 'active' : ''}`}
              onClick={() => onSelectCategory(null)}
            >
              All ({totalFaqs})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.category}
                type="button"
                className={`faq-chip-btn ${activeCategory === cat.category ? 'active' : ''}`}
                onClick={() =>
                  onSelectCategory(activeCategory === cat.category ? null : cat.category)
                }
              >
                {cat.category} ({cat.count})
              </button>
            ))}
          </div>
        </div>

        <div className="faq-browser-grid">
          {filteredFaqs.length === 0 ? (
            <div className="faq-empty-state">
              No matching FAQs found for "{searchQuery}".
            </div>
          ) : (
            filteredFaqs.map((faq) => (
              <button
                key={faq.id}
                type="button"
                className="faq-browser-card"
                onClick={() => onAskFaq(faq.question)}
              >
                <div className="faq-card-top">
                  <span className="faq-card-cat">{faq.category}</span>
                  <span className="faq-card-id">{faq.id}</span>
                </div>
                <p className="faq-card-question">{faq.question}</p>
                <span className="faq-card-cta">
                  <span>Ask Chatbot</span>
                  <ArrowRight size={13} />
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </main>
  );
}
