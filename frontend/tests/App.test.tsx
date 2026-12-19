import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';

function mockJsonResponse(data: unknown, ok = true, status = 200) {
  return Promise.resolve({
    ok,
    status,
    json: () => Promise.resolve(data),
  } as Response);
}

describe('CampusFAQ App', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith('/api/health')) {
          return mockJsonResponse({
            status: 'ok',
            app_name: 'CampusFAQ API',
            version: '1.0.0',
            faq_count: 75,
            categories_count: 10,
            similarity_threshold: 0.3,
          });
        }
        if (url.endsWith('/api/categories')) {
          return mockJsonResponse({
            categories: [{ category: 'Admissions', count: 8 }],
            total_faqs: 75,
          });
        }
        if (url.includes('/api/faqs')) {
          return mockJsonResponse({
            faqs: [
              {
                id: 'admissions_001',
                category: 'Admissions',
                question: 'How can I apply for undergraduate admission?',
              },
            ],
            total: 1,
          });
        }
        return mockJsonResponse({});
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    document.documentElement.classList.remove('light');
    document.documentElement.classList.add('dark');
  });

  it('renders welcome hero, clean top navbar, quick prompts, and disabled empty send button', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByRole('heading', { name: /Welcome to CampusFAQ/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Send question/i })).toBeDisabled();
    const collapseBtn = screen.getByRole('button', { name: /Collapse navigation sidebar/i });
    expect(collapseBtn).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /^Chat$/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /FAQ Browser/i })).toBeInTheDocument();
    expect(screen.queryByText(/university-faq-retrieval/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Student$/i })).not.toBeInTheDocument();

    await user.click(collapseBtn);
    const reopenBtn = screen.getByRole('button', { name: /Open navigation sidebar/i });
    expect(reopenBtn).toBeInTheDocument();
    await user.click(reopenBtn);
    expect(
      screen.getByRole('button', { name: /Collapse navigation sidebar/i }),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(/System Online/i)).toBeInTheDocument();
    });
  });

  it('submits a question, shows loading state, and displays matched bot response', async () => {
    const user = userEvent.setup();
    let resolveChat!: (val: Response) => void;
    const chatPromise = new Promise<Response>((resolve) => {
      resolveChat = resolve;
    });

    const fetchMock = vi.mocked(fetch);
    fetchMock.mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/api/chat')) {
        return chatPromise;
      }
      if (url.endsWith('/api/health')) {
        return mockJsonResponse({
          status: 'ok',
          app_name: 'CampusFAQ API',
          version: '1.0.0',
          faq_count: 75,
          categories_count: 10,
          similarity_threshold: 0.3,
        });
      }
      if (url.endsWith('/api/categories')) {
        return mockJsonResponse({
          categories: [{ category: 'Transcripts & Records', count: 7 }],
          total_faqs: 75,
        });
      }
      return mockJsonResponse({ faqs: [], total: 0 });
    });

    render(<App />);
    const input = screen.getByLabelText(/Type your question here/i);
    await user.type(input, 'Can I check my admission status online?');

    const sendBtn = screen.getByRole('button', { name: /Send question/i });
    expect(sendBtn).toBeEnabled();
    await user.click(sendBtn);

    expect(screen.getByText('Can I check my admission status online?')).toBeInTheDocument();
    expect(
      screen.getByRole('status', { name: /Searching FAQs with TF-IDF cosine similarity/i }),
    ).toBeInTheDocument();
    expect(sendBtn).toBeDisabled();

    resolveChat({
      ok: true,
      status: 200,
      json: () =>
        Promise.resolve({
          question: 'Can I check my admission status online?',
          answer: 'Log in to the Admissions Portal to view real-time status updates.',
          matched_faq_id: 'admissions_003',
          matched_question: 'Can I check my admission application status online?',
          category: 'Admissions',
          similarity_score: 0.842,
          matched: true,
          status: 'matched',
          suggestions: [],
        }),
    } as Response);

    await waitFor(() => {
      expect(
        screen.getByText(/Log in to the Admissions Portal to view real-time status updates\./i),
      ).toBeInTheDocument();
    });
    expect(screen.getByText(/Similarity 0\.842/i)).toBeInTheDocument();
  });

  it('displays API error message and clears conversation cleanly', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/api/chat')) {
        return mockJsonResponse({ detail: 'Backend service temporarily unavailable.' }, false, 503);
      }
      if (url.endsWith('/api/health')) {
        return mockJsonResponse({
          status: 'ok',
          app_name: 'CampusFAQ API',
          version: '1.0.0',
          faq_count: 75,
          categories_count: 10,
          similarity_threshold: 0.3,
        });
      }
      if (url.endsWith('/api/categories')) {
        return mockJsonResponse({ categories: [], total_faqs: 75 });
      }
      return mockJsonResponse({ faqs: [], total: 0 });
    });

    render(<App />);
    const input = screen.getByLabelText(/Type your question here/i);
    await user.type(input, 'Test error handling{Enter}');

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Backend service temporarily unavailable.',
      );
    });

    const clearBtn = screen.getByRole('button', { name: /Clear Chat/i });
    await user.click(clearBtn);

    expect(screen.queryByText('Test error handling')).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('displays fallback suggestions, switches Chat / FAQ Browser tabs, and toggles dark/light contrast', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/api/chat')) {
        return mockJsonResponse({
          question: 'Can you analyze bitcoin?',
          answer: 'I could not find a reliable match in the CampusFAQ knowledge base.',
          matched_faq_id: null,
          matched_question: null,
          category: null,
          similarity_score: 0.041,
          matched: false,
          status: 'fallback',
          suggestions: [
            {
              id: 'fees_001',
              category: 'Fees & Payments',
              question: 'What payment methods are accepted for tuition and fees?',
              similarity_score: 0.041,
            },
          ],
        });
      }
      if (url.endsWith('/api/health')) {
        return mockJsonResponse({
          status: 'ok',
          app_name: 'CampusFAQ API',
          version: '1.0.0',
          faq_count: 75,
          categories_count: 10,
          similarity_threshold: 0.3,
        });
      }
      if (url.endsWith('/api/categories')) {
        return mockJsonResponse({
          categories: [{ category: 'Admissions', count: 8 }],
          total_faqs: 75,
        });
      }
      return mockJsonResponse({
        faqs: [
          {
            id: 'admissions_001',
            category: 'Admissions',
            question: 'How can I apply for undergraduate admission?',
          },
        ],
        total: 1,
      });
    });

    render(<App />);
    const input = screen.getByLabelText(/Type your question here/i);
    await user.type(input, 'Can you analyze bitcoin?{Enter}');

    await waitFor(() => {
      expect(screen.getByText(/Top 3 Closest FAQs/i)).toBeInTheDocument();
    });
    expect(
      screen.getByRole('button', {
        name: /What payment methods are accepted for tuition and fees\?/i,
      }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Search FAQs/i }));
    expect(screen.getByRole('heading', { name: /All University FAQs/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /FAQ Browser/i })).toHaveAttribute(
      'aria-selected',
      'true',
    );

    await user.click(screen.getByRole('tab', { name: /^Chat$/i }));
    expect(screen.getByRole('heading', { name: /Welcome to CampusFAQ/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Toggle dark or light contrast/i }));
    expect(document.documentElement).toHaveClass('light');
  });
});
