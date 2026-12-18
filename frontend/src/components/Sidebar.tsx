import {
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  CreditCard,
  FileText,
  GraduationCap,
  ListChecks,
  MessageSquarePlus,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type { CategorySummary } from '../types/chat';
import { RobotMascot } from './RobotMascot';

interface SidebarProps {
  isOpen: boolean;
  isSearchOpen: boolean;
  categories: CategorySummary[];
  totalFaqs: number;
  activeCategory: string | null;
  isOnline: boolean;
  appVersion: string;
  onToggleSidebar: () => void;
  onNewChat: () => void;
  onToggleSearch: () => void;
  onSelectCategory: (category: string) => void;
  onClearCategory: () => void;
}

function getCategoryIcon(category: string) {
  switch (category) {
    case 'Admissions':
      return <GraduationCap size={16} />;
    case 'Registration & Enrollment':
      return <ListChecks size={16} />;
    case 'Academic Programs':
      return <BookOpen size={16} />;
    case 'Fees & Payments':
      return <CreditCard size={16} />;
    case 'Examinations':
      return <Calendar size={16} />;
    case 'Academic Calendar':
      return <Calendar size={16} />;
    case 'Student Services':
      return <Sparkles size={16} />;
    case 'Graduation':
      return <CheckCircle2 size={16} />;
    case 'Transcripts & Records':
      return <FileText size={16} />;
    case 'Campus Facilities':
      return <Building2 size={16} />;
    default:
      return <BookOpen size={16} />;
  }
}

export function Sidebar({
  isOpen,
  isSearchOpen,
  categories,
  totalFaqs,
  activeCategory,
  isOnline,
  appVersion,
  onToggleSidebar,
  onNewChat,
  onToggleSearch,
  onSelectCategory,
  onClearCategory,
}: SidebarProps) {
  return (
    <aside
      id="left-sidebar"
      aria-label="CampusFAQ Navigation Sidebar"
      className={`sidebar-panel ${isOpen ? 'open' : 'collapsed'}`}
    >
      <div className="sidebar-brand-row">
        <div className="sidebar-brand-left">
          <div className="brand-mascot-box">
            <RobotMascot className="mascot-sm" />
          </div>
          <div className="brand-text-wrap">
            <div className="brand-serif-title">CampusFAQ</div>
            <p className="brand-mono-sub">Ask. Learn.</p>
          </div>
        </div>

        <button
          id="sidebar-collapse-btn"
          type="button"
          className="sidebar-collapse-btn"
          onClick={onToggleSidebar}
          aria-label="Collapse navigation sidebar"
          title="Hide Sidebar (Alt+B)"
        >
          <X size={16} />
        </button>
      </div>

      <div className="sidebar-scroll">
        <div className="sidebar-actions">
          <button
            id="btn-new-chat"
            type="button"
            className="btn-primary-mono"
            onClick={onNewChat}
          >
            <span className="btn-inline-left">
              <MessageSquarePlus size={16} />
              <span>New Chat</span>
            </span>
            <span className="btn-mono-hint">RESET</span>
          </button>

          <button
            id="btn-search-faqs"
            type="button"
            className={`btn-secondary-mono ${isSearchOpen ? 'active' : ''}`}
            onClick={onToggleSearch}
          >
            <span className="btn-inline-left">
              <Search size={16} />
              <span>Search FAQs</span>
            </span>
            <span className="btn-mono-count">{totalFaqs}</span>
          </button>
        </div>

        <div className="sidebar-categories-block">
          <div className="categories-header-row">
            <span className="categories-label">Categories</span>
            {activeCategory && (
              <button
                type="button"
                className="categories-clear-link"
                onClick={onClearCategory}
              >
                All
              </button>
            )}
          </div>

          <ul className="categories-list" role="list">
            {categories.map((cat) => {
              const selected = activeCategory === cat.category;
              return (
                <li key={cat.category}>
                  <button
                    type="button"
                    className={`category-btn ${selected ? 'active' : ''}`}
                    onClick={() => onSelectCategory(cat.category)}
                  >
                    <span className="category-btn-left">
                      <span className="category-btn-icon">{getCategoryIcon(cat.category)}</span>
                      <span className="category-btn-name">{cat.category}</span>
                    </span>
                    <span className="category-btn-count">{cat.count}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <div className="sidebar-footer">
        <div className="status-card-mono">
          <div className="status-card-left">
            <span className={`status-indicator-dot ${isOnline ? 'online' : 'offline'}`} />
            <div>
              <div className="status-card-title">
                {isOnline ? 'System Online' : 'System Offline'}
              </div>
              <div className="status-card-sub">
                TF-IDF · v{appVersion}
              </div>
            </div>
          </div>
          <span className="status-pill-mono">NLP</span>
        </div>
        <p className="sidebar-disclaimer">
          University FAQ Knowledge Base
        </p>
      </div>
    </aside>
  );
}
