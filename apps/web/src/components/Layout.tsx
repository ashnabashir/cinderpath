import { Outlet, Link, useLocation } from 'react-router-dom';
import { Button } from '@cinderpath/ui';
import { useAuth } from '../lib/auth';
import { CommandPalette, useCommandPalette } from './CommandPalette';
import { useGlobalShortcuts } from './KeyboardShortcuts';

export function Layout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const { isOpen, open, close } = useCommandPalette();
  
  useGlobalShortcuts();

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="flex h-screen flex-col bg-ink">
      <header className="flex h-14 items-center border-b border-border bg-surface-base px-6">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2">
            <svg width="24" height="24" viewBox="0 0 32 32" fill="none">
              <circle cx="16" cy="8" r="3" fill="#E95F4D"/>
              <circle cx="16" cy="16" r="3" fill="#E95F4D"/>
              <circle cx="16" cy="24" r="3" fill="#5FE9A0"/>
              <line x1="16" y1="11" x2="16" y2="13" stroke="#9BA3AD" strokeWidth="1.5" strokeDasharray="2 2"/>
              <line x1="16" y1="19" x2="16" y2="21" stroke="#9BA3AD" strokeWidth="1.5" strokeDasharray="2 2"/>
            </svg>
            <span className="font-bold text-ember-coral">Cinderpath</span>
          </Link>
          <nav className="flex gap-1">
            <Link
              to="/"
              className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
                isActive('/') ? 'bg-surface-elevated text-text-primary' : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              Dashboard
            </Link>
            <Link
              to="/issues"
              className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
                isActive('/issues') || location.pathname.startsWith('/issues/')
                  ? 'bg-surface-elevated text-text-primary'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              Issues
            </Link>
            <Link
              to="/board"
              className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
                isActive('/board') ? 'bg-surface-elevated text-text-primary' : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              Board
            </Link>
            <Link
              to="/teams"
              className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
                isActive('/teams') ? 'bg-surface-elevated text-text-primary' : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              Teams
            </Link>
            <Link
              to="/projects"
              className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
                isActive('/projects') ? 'bg-surface-elevated text-text-primary' : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              Projects
            </Link>
            <Link
              to="/activity"
              className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
                isActive('/activity') ? 'bg-surface-elevated text-text-primary' : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              Activity
            </Link>
            <Link
              to="/notifications"
              className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
                isActive('/notifications') ? 'bg-surface-elevated text-text-primary' : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              Notifications
            </Link>
          </nav>
        </div>
        <div className="ml-auto flex items-center gap-3">
          <button
            onClick={open}
            className="flex items-center gap-2 rounded-md border border-border bg-surface-base px-3 py-1.5 text-sm text-text-tertiary hover:bg-surface-hover"
          >
            <span>Search</span>
            <kbd className="rounded bg-surface-hover px-1.5 py-0.5 font-mono text-xs">⌘K</kbd>
          </button>
          <span className="text-sm text-text-secondary">{user?.name}</span>
          <Button variant="ghost" size="sm" onClick={() => logout()}>
            Sign out
          </Button>
        </div>
      </header>
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
      <CommandPalette isOpen={isOpen} onClose={close} />
    </div>
  );
}
