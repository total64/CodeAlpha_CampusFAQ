import { Moon, PanelLeft, Sun } from 'lucide-react';

export type ActiveView = 'chat' | 'browser';

interface TopBarProps {
  sidebarOpen: boolean;
  activeView: ActiveView;
  isDark: boolean;
  onToggleSidebar: () => void;
  onSelectView: (view: ActiveView) => void;
  onToggleTheme: () => void;
}

export function TopBar({
  sidebarOpen,
  activeView,
  isDark,
  onToggleSidebar,
  onSelectView,
  onToggleTheme,
}: TopBarProps) {
  return (
    <header className="topbar-mono">
      <div className="topbar-left">
        {!sidebarOpen && (
          <button
            id="sidebar-toggle-btn"
            type="button"
            className="topbar-toggle-btn"
            onClick={onToggleSidebar}
            aria-label="Open navigation sidebar"
            aria-expanded={sidebarOpen}
            title="Show Sidebar (Alt+B)"
          >
            <PanelLeft size={16} />
          </button>
        )}
      </div>

      <div className="topbar-right">
        <div className="view-tabs-group" role="tablist" aria-label="Workspace view">
          <button
            id="view-tab-chat"
            type="button"
            role="tab"
            aria-selected={activeView === 'chat'}
            className={`view-tab-btn ${activeView === 'chat' ? 'active' : ''}`}
            onClick={() => onSelectView('chat')}
          >
            Chat
          </button>
          <button
            id="view-tab-browser"
            type="button"
            role="tab"
            aria-selected={activeView === 'browser'}
            className={`view-tab-btn ${activeView === 'browser' ? 'active' : ''}`}
            onClick={() => onSelectView('browser')}
          >
            FAQ Browser
          </button>
        </div>

        <button
          id="theme-toggle-btn"
          type="button"
          className="icon-circle-btn"
          onClick={onToggleTheme}
          aria-label="Toggle dark or light contrast"
          title="Toggle Dark / Light Contrast"
        >
          {isDark ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>
    </header>
  );
}
