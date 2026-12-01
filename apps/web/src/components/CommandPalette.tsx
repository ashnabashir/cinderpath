import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Input } from '@cinderpath/ui';
import { api } from '../lib/api';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

interface SearchResult {
  issues: Array<{
    id: string;
    title: string;
    number: number;
    team: { key: string };
  }>;
  users: Array<{
    id: string;
    name: string;
    email: string;
  }>;
  teams: Array<{
    id: string;
    name: string;
    key: string;
  }>;
  projects: Array<{
    id: string;
    name: string;
  }>;
}

export function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  const { data } = useQuery({
    queryKey: ['search', 'global', query],
    queryFn: () => api.get<SearchResult>('/search/global', { params: { q: query } }),
    enabled: isOpen && query.length > 0,
  });

  const allResults = [
    ...(data?.issues.map((issue) => ({
      type: 'issue' as const,
      id: issue.id,
      title: `${issue.team.key}-${issue.number}: ${issue.title}`,
      action: () => navigate(`/issues/${issue.id}`),
    })) || []),
    ...(data?.projects.map((project) => ({
      type: 'project' as const,
      id: project.id,
      title: project.name,
      action: () => navigate('/projects'),
    })) || []),
    ...(data?.teams.map((team) => ({
      type: 'team' as const,
      id: team.id,
      title: `${team.name} (${team.key})`,
      action: () => navigate('/teams'),
    })) || []),
  ];

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!isOpen) return;

      if (e.key === 'Escape') {
        onClose();
        e.preventDefault();
      } else if (e.key === 'ArrowDown') {
        setSelectedIndex((i) => Math.min(i + 1, allResults.length - 1));
        e.preventDefault();
      } else if (e.key === 'ArrowUp') {
        setSelectedIndex((i) => Math.max(i - 1, 0));
        e.preventDefault();
      } else if (e.key === 'Enter' && allResults[selectedIndex]) {
        allResults[selectedIndex].action();
        onClose();
        e.preventDefault();
      }
    },
    [isOpen, selectedIndex, allResults, onClose]
  );

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-20"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-lg border border-border bg-surface-elevated shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b border-border p-4">
          <Input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search issues, projects, teams... (Cmd+K)"
            className="border-0 bg-transparent text-lg focus:ring-0"
          />
        </div>
        <div className="max-h-96 overflow-y-auto">
          {query.length === 0 ? (
            <div className="p-8 text-center text-text-tertiary">
              <p>Type to search across your workspace</p>
              <div className="mt-4 space-y-2 text-sm">
                <p>
                  <kbd className="rounded bg-surface-hover px-2 py-1 font-mono text-xs">↑</kbd>{' '}
                  <kbd className="rounded bg-surface-hover px-2 py-1 font-mono text-xs">↓</kbd>{' '}
                  to navigate
                </p>
                <p>
                  <kbd className="rounded bg-surface-hover px-2 py-1 font-mono text-xs">↵</kbd>{' '}
                  to select
                </p>
                <p>
                  <kbd className="rounded bg-surface-hover px-2 py-1 font-mono text-xs">esc</kbd>{' '}
                  to close
                </p>
              </div>
            </div>
          ) : allResults.length === 0 ? (
            <div className="p-8 text-center text-text-tertiary">No results found</div>
          ) : (
            <div className="py-2">
              {allResults.map((result, index) => (
                <button
                  key={result.id}
                  onClick={result.action}
                  className={`flex w-full items-center gap-3 px-4 py-2 text-left transition-colors ${
                    index === selectedIndex
                      ? 'bg-ember-coral text-white'
                      : 'text-text-primary hover:bg-surface-hover'
                  }`}
                  onMouseEnter={() => setSelectedIndex(index)}
                >
                  <span
                    className={`rounded px-2 py-0.5 text-xs font-medium ${
                      index === selectedIndex
                        ? 'bg-white/20'
                        : 'bg-surface-hover text-text-tertiary'
                    }`}
                  >
                    {result.type}
                  </span>
                  <span className="flex-1">{result.title}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function useCommandPalette() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen((open) => !open);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  return {
    isOpen,
    open: () => setIsOpen(true),
    close: () => setIsOpen(false),
  };
}
