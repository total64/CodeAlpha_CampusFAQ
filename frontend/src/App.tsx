import { useEffect, useState } from 'react';
import { ChatWindow } from './components/ChatWindow';
import { FaqBrowserView } from './components/FaqBrowserView';
import { Sidebar } from './components/Sidebar';
import { TopBar, type ActiveView } from './components/TopBar';
import { fetchCategories, fetchFaqs, fetchHealth, sendChatQuestion } from './services/api';
import type { CategorySummary, ChatMessage, FAQListItem } from './types/chat';

const HERO_PROMPTS = [
  'How do I register for courses?',
  'What payment methods are accepted for tuition?',
  'How do I request an academic transcript?',
  'Where can I view the final exam timetable?',
];

const QUICK_QUESTIONS = [
  'How do I apply for undergraduate admission?',
  'How can I add or drop a course after classes begin?',
  'Where can I find the curriculum and credit requirements for my degree?',
  'Can I pay my semester tuition in monthly installments?',
  'When are final semester grades released?',
  'How can I obtain an official enrollment verification letter?',
];

function formatTime(date: Date = new Date()): string {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function createWelcomeMessage(): ChatMessage {
  return {
    id: 'welcome-msg',
    sender: 'bot',
    text:
      'Hello! Welcome to CampusFAQ. Ask a question about admissions, registration, academic programs, fees, exams, calendar, student services, graduation, transcripts, or campus facilities.',
    timestamp: formatTime(),
    meta: 'Session Started',
    feedback: null,
  };
}

export function App() {
  const [isDark, setIsDark] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeView, setActiveView] = useState<ActiveView>('chat');
  const [focusBrowserSearch, setFocusBrowserSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>(() => [createWelcomeMessage()]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [isOnline, setIsOnline] = useState(false);
  const [appVersion, setAppVersion] = useState('1.0.0');
  const [similarityThreshold, setSimilarityThreshold] = useState(0.3);
  const [categories, setCategories] = useState<CategorySummary[]>([]);
  const [totalFaqs, setTotalFaqs] = useState(0);
  const [faqs, setFaqs] = useState<FAQListItem[]>([]);

  useEffect(() => {
    const html = document.documentElement;
    if (isDark) {
      html.classList.remove('light');
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
      html.classList.add('light');
    }
  }, [isDark]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.altKey && event.key.toLowerCase() === 'b') {
        event.preventDefault();
        setSidebarOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    let active = true;

    async function loadInitialData() {
      try {
        const [health, catResp, faqResp] = await Promise.all([
          fetchHealth(),
          fetchCategories(),
          fetchFaqs(),
        ]);
        if (!active) {
          return;
        }
        setIsOnline(health.status === 'ok');
        setAppVersion(health.version);
        setSimilarityThreshold(health.similarity_threshold);
        setCategories(catResp.categories);
        setTotalFaqs(catResp.total_faqs);
        setFaqs(faqResp.faqs);
      } catch {
        if (!active) {
          return;
        }
        setIsOnline(false);
      }
    }

    void loadInitialData();
    return () => {
      active = false;
    };
  }, []);

  const showToast = (text: string) => {
    setToastMessage(text);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === text ? null : prev));
    }, 2200);
  };

  const handleSubmitQuestion = async (rawQuestion: string) => {
    const trimmed = rawQuestion.trim();
    if (!trimmed || isLoading) {
      return;
    }

    setErrorMessage(null);
    setInputValue('');
    setActiveView('chat');
    setFocusBrowserSearch(false);

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
      sender: 'user',
      text: trimmed,
      timestamp: formatTime(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const response = await sendChatQuestion(trimmed);
      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
        sender: 'bot',
        text: response.answer,
        timestamp: formatTime(),
        matched: response.matched,
        status: response.status,
        category: response.category,
        matchedQuestion: response.matched_question,
        similarityScore: response.similarity_score,
        suggestions: response.suggestions,
        feedback: null,
      };
      setMessages((prev) => [...prev, botMsg]);
      setIsOnline(true);
    } catch (err) {
      const detail =
        err instanceof Error && err.message
          ? err.message
          : 'Unable to reach the CampusFAQ backend server.';
      setErrorMessage(detail);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearChat = () => {
    setActiveCategory(null);
    setMessages([createWelcomeMessage()]);
    setErrorMessage(null);
    setActiveView('chat');
    setFocusBrowserSearch(false);
  };

  const handleSelectCategory = (category: string) => {
    const nextCategory = activeCategory === category ? null : category;
    setActiveCategory(nextCategory);
    if (nextCategory) {
      setActiveView('browser');
      setFocusBrowserSearch(false);
    }
    if (window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  };

  const handleRateMessage = (messageId: string, rating: 'helpful' | 'unhelpful') => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId
          ? { ...m, feedback: m.feedback === rating ? null : rating }
          : m,
      ),
    );
  };

  return (
    <div className="page-backdrop">
      {sidebarOpen && (
        <div
          className="mobile-backdrop lg-hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <div className="outer-frame">
        <div className="app-card">
          <Sidebar
            isOpen={sidebarOpen}
            isSearchOpen={activeView === 'browser'}
            categories={categories}
            totalFaqs={totalFaqs}
            activeCategory={activeCategory}
            isOnline={isOnline}
            appVersion={appVersion}
            onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
            onNewChat={() => {
              handleClearChat();
              if (window.innerWidth < 1024) {
                setSidebarOpen(false);
              }
            }}
            onToggleSearch={() => {
              setActiveView('browser');
              setFocusBrowserSearch(true);
              if (window.innerWidth < 1024) {
                setSidebarOpen(false);
              }
            }}
            onSelectCategory={handleSelectCategory}
            onClearCategory={() => setActiveCategory(null)}
          />

          <div className="workspace-col">
            <TopBar
              sidebarOpen={sidebarOpen}
              activeView={activeView}
              isDark={isDark}
              onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
              onSelectView={(view) => {
                setActiveView(view);
                setFocusBrowserSearch(false);
              }}
              onToggleTheme={() => setIsDark((prev) => !prev)}
            />

            {activeView === 'chat' ? (
              <ChatWindow
                messages={messages}
                inputValue={inputValue}
                isLoading={isLoading}
                errorMessage={errorMessage}
                similarityThreshold={similarityThreshold}
                heroPrompts={HERO_PROMPTS}
                quickQuestions={QUICK_QUESTIONS}
                onInputChange={setInputValue}
                onSubmitQuestion={(q) => void handleSubmitQuestion(q)}
                onClearChat={handleClearChat}
                onDismissError={() => setErrorMessage(null)}
                onRateMessage={handleRateMessage}
                onCopySuccess={showToast}
              />
            ) : (
              <FaqBrowserView
                faqs={faqs}
                categories={categories}
                totalFaqs={totalFaqs}
                activeCategory={activeCategory}
                searchQuery={searchQuery}
                shouldFocusSearch={focusBrowserSearch}
                onSearchChange={setSearchQuery}
                onSelectCategory={setActiveCategory}
                onBackToChat={() => {
                  setActiveView('chat');
                  setFocusBrowserSearch(false);
                }}
                onAskFaq={(q) => void handleSubmitQuestion(q)}
              />
            )}
          </div>
        </div>
      </div>

      {toastMessage && (
        <div className="toast-mono" role="status" aria-live="polite">
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default App;
