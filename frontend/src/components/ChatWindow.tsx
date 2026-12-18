import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Paperclip,
  Send,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  User,
} from 'lucide-react';
import type { ChatMessage } from '../types/chat';
import { RobotMascot } from './RobotMascot';

interface ChatWindowProps {
  messages: ChatMessage[];
  inputValue: string;
  isLoading: boolean;
  errorMessage: string | null;
  similarityThreshold: number;
  heroPrompts: string[];
  quickQuestions: string[];
  onInputChange: (value: string) => void;
  onSubmitQuestion: (question: string) => void;
  onClearChat: () => void;
  onDismissError: () => void;
  onRateMessage: (messageId: string, rating: 'helpful' | 'unhelpful') => void;
  onCopySuccess: (message: string) => void;
}

export function ChatWindow({
  messages,
  inputValue,
  isLoading,
  errorMessage,
  similarityThreshold,
  heroPrompts,
  quickQuestions,
  onInputChange,
  onSubmitQuestion,
  onClearChat,
  onDismissError,
  onRateMessage,
  onCopySuccess,
}: ChatWindowProps) {
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [quickPickerOpen, setQuickPickerOpen] = useState(false);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const canSend = inputValue.trim().length > 0 && !isLoading;

  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSend) {
      return;
    }
    setQuickPickerOpen(false);
    onSubmitQuestion(inputValue);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      onCopySuccess('Reply copied to clipboard.');
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
    } catch {
      onCopySuccess('Copy is not supported in this browser context.');
    }
  };

  const handleInsertQuickQuestion = (question: string) => {
    setQuickPickerOpen(false);
    onInputChange(question);
    inputRef.current?.focus();
  };

  return (
    <>
      <main id="chat-stage" className="chat-stage-scroll">
        <div className="chat-stage-inner">
          <section id="welcome-hero" className="welcome-hero">
            <div className="hero-mascot-frame robot-float">
              <RobotMascot className="mascot-hero" label="CampusFAQ AI Robot Mascot" />
            </div>

            <h1 className="hero-serif-title">Welcome to CampusFAQ</h1>
            <p className="hero-subtitle">
              Your University FAQ Chatbot. Ask anything about student services.
            </p>

            <div className="hero-prompt-pills">
              {heroPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  className="hero-pill-btn"
                  disabled={isLoading}
                  onClick={() => onSubmitQuestion(prompt)}
                >
                  {prompt}
                </button>
              ))}
            </div>
          </section>

          <div
            id="message-thread"
            className="message-thread"
            role="log"
            aria-live="polite"
            aria-label="Conversation History"
          >
            {messages.map((msg) => {
              if (msg.sender === 'user') {
                return (
                  <div key={msg.id} className="msg-row user">
                    <div className="msg-user-col">
                      <div className="msg-bubble user">{msg.text}</div>
                      <span className="msg-timestamp">{msg.timestamp}</span>
                    </div>
                    <div className="msg-avatar user" aria-hidden="true">
                      <User size={16} />
                    </div>
                  </div>
                );
              }

              const metaLine =
                msg.meta ??
                (msg.status === 'matched' && msg.category
                  ? `${msg.category} · Similarity ${(msg.similarityScore ?? 0).toFixed(3)}`
                  : msg.status === 'fallback'
                    ? `Fallback · Top Similarity ${(msg.similarityScore ?? 0).toFixed(3)} (< ${similarityThreshold.toFixed(2)})`
                    : msg.status === 'empty_input'
                      ? 'Input Notice'
                      : undefined);

              return (
                <div key={msg.id} className="msg-row bot">
                  <div className="msg-avatar bot" aria-hidden="true">
                    <RobotMascot className="mascot-xs" />
                  </div>

                  <div className="msg-bot-col">
                    <div className="msg-bubble bot">
                      {metaLine && <div className="msg-meta-mono">{metaLine}</div>}
                      <p className="msg-body-text">{msg.text}</p>

                      {msg.suggestions && msg.suggestions.length > 0 && (
                        <div className="msg-suggestions-wrap">
                          <p className="msg-suggestions-heading">Top 3 Closest FAQs</p>
                          <div className="msg-suggestions-list">
                            {msg.suggestions.map((item) => (
                              <button
                                key={item.id}
                                type="button"
                                className="msg-suggestion-btn"
                                disabled={isLoading}
                                onClick={() => onSubmitQuestion(item.question)}
                              >
                                <span className="msg-suggestion-cat">[{item.category}]</span>
                                <span>{item.question}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="msg-actions-row">
                      <span className="msg-timestamp">{msg.timestamp}</span>

                      <button
                        type="button"
                        className="msg-action-btn"
                        onClick={() => void handleCopy(msg.id, msg.text)}
                      >
                        {copiedId === msg.id ? <Check size={12} /> : <Copy size={12} />}
                        <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                      </button>

                      <button
                        type="button"
                        className={`msg-action-btn ${msg.feedback === 'helpful' ? 'selected' : ''}`}
                        aria-label="Mark reply as helpful"
                        onClick={() => onRateMessage(msg.id, 'helpful')}
                      >
                        <ThumbsUp size={12} />
                        <span>Helpful</span>
                      </button>

                      <button
                        type="button"
                        className={`msg-action-btn ${msg.feedback === 'unhelpful' ? 'selected' : ''}`}
                        aria-label="Mark reply as not helpful"
                        onClick={() => onRateMessage(msg.id, 'unhelpful')}
                      >
                        <ThumbsDown size={12} />
                        <span>Not helpful</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}

            {isLoading && (
              <div className="msg-row bot">
                <div className="msg-avatar bot" aria-hidden="true">
                  <RobotMascot className="mascot-xs" />
                </div>
                <div
                  className="typing-pill"
                  role="status"
                  aria-label="Searching FAQs with TF-IDF cosine similarity"
                >
                  <span>TF-IDF cosine match</span>
                  <span className="typing-dots" aria-hidden="true">
                    <span className="typing-dot" />
                    <span className="typing-dot" />
                    <span className="typing-dot" />
                  </span>
                </div>
              </div>
            )}

            <div ref={scrollEndRef} />
          </div>
        </div>
      </main>

      {errorMessage && (
        <div className="error-banner-mono" role="alert">
          <span>{errorMessage}</span>
          <button type="button" className="error-dismiss-btn" onClick={onDismissError}>
            Dismiss
          </button>
        </div>
      )}

      <footer className="composer-footer">
        <div className="composer-inner">
          {quickPickerOpen && (
            <div id="quick-picker-popover" className="quick-picker-popover">
              <div className="quick-picker-header">
                <span className="quick-picker-label">Quick Questions</span>
                <button
                  type="button"
                  className="quick-picker-dismiss"
                  onClick={() => setQuickPickerOpen(false)}
                >
                  Dismiss
                </button>
              </div>
              <div className="quick-picker-list">
                {quickQuestions.map((q) => (
                  <button
                    key={q}
                    type="button"
                    className="quick-picker-chip"
                    onClick={() => handleInsertQuickQuestion(q)}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          <form className="composer-form-mono" onSubmit={handleFormSubmit}>
            <button
              id="attach-quick-btn"
              type="button"
              className="composer-circle-btn"
              onClick={() => setQuickPickerOpen((prev) => !prev)}
              aria-label="Insert quick FAQ question"
              title="Quick Questions"
            >
              <Paperclip size={16} className="paperclip-tilt" />
            </button>

            <input
              ref={inputRef}
              id="question-input"
              type="text"
              className="composer-text-input"
              autoComplete="off"
              maxLength={300}
              value={inputValue}
              onChange={(e) => onInputChange(e.target.value)}
              placeholder="Type your question here..."
              aria-label="Type your question here"
            />

            <button
              id="send-question-btn"
              type="submit"
              className="composer-send-btn"
              disabled={!canSend}
              aria-label="Send question"
            >
              <Send size={16} />
            </button>

            <button
              type="button"
              className="composer-clear-btn"
              onClick={onClearChat}
              disabled={isLoading || messages.length <= 1}
              aria-label="Clear Chat"
            >
              <Trash2 size={14} />
              <span className="clear-btn-text">Clear Chat</span>
            </button>
          </form>

          <div className="composer-meta-footer">
            <span>
              Session-only chat · Similarity threshold: {similarityThreshold.toFixed(2)}
            </span>
            <span>UNIVERSITY FAQ KNOWLEDGE BASE</span>
          </div>
        </div>
      </footer>
    </>
  );
}
