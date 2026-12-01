import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export interface KeyboardShortcut {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
  action: () => void;
  description: string;
}

export function useKeyboardShortcuts(shortcuts: KeyboardShortcut[]) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      for (const shortcut of shortcuts) {
        const ctrlMatch = shortcut.ctrlKey === undefined || shortcut.ctrlKey === e.ctrlKey;
        const metaMatch = shortcut.metaKey === undefined || shortcut.metaKey === e.metaKey;
        const shiftMatch = shortcut.shiftKey === undefined || shortcut.shiftKey === e.shiftKey;
        const altMatch = shortcut.altKey === undefined || shortcut.altKey === e.altKey;

        if (
          e.key.toLowerCase() === shortcut.key.toLowerCase() &&
          ctrlMatch &&
          metaMatch &&
          shiftMatch &&
          altMatch
        ) {
          e.preventDefault();
          shortcut.action();
          break;
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [shortcuts]);
}

export function useGlobalShortcuts() {
  const navigate = useNavigate();

  const shortcuts: KeyboardShortcut[] = [
    {
      key: 'g',
      shiftKey: false,
      action: () => {
        const secondKey = prompt('Go to: (d)ashboard, (i)ssues, (b)oard, (t)eams, (p)rojects');
        switch (secondKey?.toLowerCase()) {
          case 'd':
            navigate('/');
            break;
          case 'i':
            navigate('/issues');
            break;
          case 'b':
            navigate('/board');
            break;
          case 't':
            navigate('/teams');
            break;
          case 'p':
            navigate('/projects');
            break;
        }
      },
      description: 'Go to... (press g then d/i/b/t/p)',
    },
    {
      key: '?',
      shiftKey: true,
      action: () => {
        alert(
          'Keyboard Shortcuts:\n\n' +
            'Cmd/Ctrl + K - Command palette\n' +
            'g + d - Dashboard\n' +
            'g + i - Issues\n' +
            'g + b - Board\n' +
            'g + t - Teams\n' +
            'g + p - Projects\n' +
            'c - Create issue\n' +
            '? - Show shortcuts'
        );
      },
      description: 'Show shortcuts help',
    },
  ];

  useKeyboardShortcuts(shortcuts);
}

export function KeyboardShortcutsHelp() {
  return (
    <div className="fixed bottom-4 right-4 rounded-lg border border-border bg-surface-elevated p-4 text-xs text-text-secondary shadow-lg">
      <p className="mb-2 font-semibold text-text-primary">Keyboard Shortcuts</p>
      <div className="space-y-1">
        <div className="flex justify-between gap-4">
          <span>Command palette</span>
          <kbd className="rounded bg-surface-hover px-2 py-0.5 font-mono">⌘K</kbd>
        </div>
        <div className="flex justify-between gap-4">
          <span>Dashboard</span>
          <kbd className="rounded bg-surface-hover px-2 py-0.5 font-mono">G D</kbd>
        </div>
        <div className="flex justify-between gap-4">
          <span>Issues</span>
          <kbd className="rounded bg-surface-hover px-2 py-0.5 font-mono">G I</kbd>
        </div>
        <div className="flex justify-between gap-4">
          <span>Board</span>
          <kbd className="rounded bg-surface-hover px-2 py-0.5 font-mono">G B</kbd>
        </div>
        <div className="flex justify-between gap-4">
          <span>Show help</span>
          <kbd className="rounded bg-surface-hover px-2 py-0.5 font-mono">?</kbd>
        </div>
      </div>
    </div>
  );
}
