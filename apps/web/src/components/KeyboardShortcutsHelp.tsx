import React, { useState, useEffect } from 'react';
import { useShortcutManager, KeyBinding, ShortcutCategory } from '../lib/keyboard-shortcuts';

interface KeyboardShortcutsHelpProps {
  isOpen: boolean;
  onClose: () => void;
}

export function KeyboardShortcutsHelp({ isOpen, onClose }: KeyboardShortcutsHelpProps) {
  const { categories, mode, customize, reset } = useShortcutManager();
  const [editingShortcut, setEditingShortcut] = useState<KeyBinding | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (isOpen) {
      const handleEscape = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          onClose();
        }
      };
      window.addEventListener('keydown', handleEscape);
      return () => window.removeEventListener('keydown', handleEscape);
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const filteredCategories = categories
    .map(category => ({
      ...category,
      shortcuts: category.shortcuts.filter(
        shortcut =>
          shortcut.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
          shortcut.key.toLowerCase().includes(searchQuery.toLowerCase())
      ),
    }))
    .filter(category => category.shortcuts.length > 0);

  const formatKeyCombo = (binding: KeyBinding): string => {
    const parts: string[] = [];
    if (binding.ctrl) parts.push('Ctrl');
    if (binding.alt) parts.push('Alt');
    if (binding.shift) parts.push('Shift');
    if (binding.meta) parts.push('⌘');
    parts.push(binding.key.toUpperCase());
    return parts.join(' + ');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-surface border border-ink-600 rounded-lg shadow-2xl max-w-4xl w-full max-h-[80vh] overflow-hidden">
        <div className="flex items-center justify-between p-6 border-b border-ink-600">
          <div>
            <h2 className="text-2xl font-bold text-ink-50">Keyboard Shortcuts</h2>
            <p className="text-sm text-ink-400 mt-1">
              Learn shortcuts to navigate faster • Press ? to toggle this panel
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-ink-400 hover:text-ink-100 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <div className="p-6 border-b border-ink-600">
          <div className="relative">
            <input
              type="text"
              placeholder="Search shortcuts..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full px-4 py-2 pl-10 bg-surface-light border border-ink-600 rounded-lg text-ink-100 placeholder-ink-500 focus:outline-none focus:ring-2 focus:ring-primary"
              autoFocus
            />
            <svg
              className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-ink-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>

          <div className="flex items-center gap-4 mt-4">
            <div className="flex items-center gap-2">
              <span className="text-sm text-ink-400">Mode:</span>
              <span className="px-3 py-1 bg-surface-lighter rounded text-ink-100 text-sm font-medium">
                {mode.charAt(0).toUpperCase() + mode.slice(1)}
              </span>
            </div>
            <button
              onClick={reset}
              className="text-sm text-primary hover:text-primary-400 transition-colors"
            >
              Reset to defaults
            </button>
          </div>
        </div>

        <div className="overflow-y-auto max-h-[50vh] p-6">
          {filteredCategories.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-ink-400 text-lg">No shortcuts found</div>
              <p className="text-ink-500 text-sm mt-2">
                Try a different search query
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {filteredCategories.map(category => (
                <div key={category.name}>
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-xl">{category.icon}</span>
                    <h3 className="text-lg font-semibold text-ink-100">
                      {category.name}
                    </h3>
                  </div>

                  <div className="space-y-2">
                    {category.shortcuts.map((shortcut, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-3 bg-surface-light rounded-lg hover:bg-surface-lighter transition-colors"
                      >
                        <div className="flex-1">
                          <div className="text-ink-200 text-sm">
                            {shortcut.description}
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-1">
                            {shortcut.ctrl && (
                              <kbd className="px-2 py-1 bg-ink-800 text-ink-200 rounded text-xs font-mono">
                                Ctrl
                              </kbd>
                            )}
                            {shortcut.alt && (
                              <kbd className="px-2 py-1 bg-ink-800 text-ink-200 rounded text-xs font-mono">
                                Alt
                              </kbd>
                            )}
                            {shortcut.shift && (
                              <kbd className="px-2 py-1 bg-ink-800 text-ink-200 rounded text-xs font-mono">
                                Shift
                              </kbd>
                            )}
                            {shortcut.meta && (
                              <kbd className="px-2 py-1 bg-ink-800 text-ink-200 rounded text-xs font-mono">
                                ⌘
                              </kbd>
                            )}
                            <kbd className="px-2 py-1 bg-ink-800 text-ink-200 rounded text-xs font-mono">
                              {shortcut.key.toUpperCase()}
                            </kbd>
                          </div>

                          <button
                            onClick={() => setEditingShortcut(shortcut)}
                            className="text-xs text-ink-500 hover:text-primary transition-colors"
                            title="Customize shortcut"
                          >
                            Edit
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-6 bg-surface-light border-t border-ink-600">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <h4 className="font-semibold text-ink-100 mb-2">Pro Tips</h4>
              <ul className="space-y-1 text-ink-400">
                <li>• Press <kbd className="px-1.5 py-0.5 bg-ink-800 rounded text-xs">?</kbd> anytime to open this help</li>
                <li>• Use Vim-style <kbd className="px-1.5 py-0.5 bg-ink-800 rounded text-xs">j</kbd>/<kbd className="px-1.5 py-0.5 bg-ink-800 rounded text-xs">k</kbd> for navigation</li>
                <li>• Customize any shortcut to your preference</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-ink-100 mb-2">Quick Actions</h4>
              <ul className="space-y-1 text-ink-400">
                <li>• <kbd className="px-1.5 py-0.5 bg-ink-800 rounded text-xs">C</kbd> Create new issue</li>
                <li>• <kbd className="px-1.5 py-0.5 bg-ink-800 rounded text-xs">/</kbd> Focus search</li>
                <li>• <kbd className="px-1.5 py-0.5 bg-ink-800 rounded text-xs">Ctrl</kbd> + <kbd className="px-1.5 py-0.5 bg-ink-800 rounded text-xs">K</kbd> Command palette</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {editingShortcut && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/40">
          <div className="bg-surface border border-ink-600 rounded-lg p-6 max-w-md w-full">
            <h3 className="text-lg font-semibold text-ink-100 mb-4">
              Customize Shortcut
            </h3>
            <p className="text-sm text-ink-400 mb-4">
              Press your desired key combination
            </p>
            <div className="p-4 bg-surface-light rounded-lg border border-ink-600 mb-4">
              <div className="text-center text-ink-300">
                {formatKeyCombo(editingShortcut)}
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setEditingShortcut(null)}
                className="flex-1 px-4 py-2 bg-surface-light text-ink-100 rounded hover:bg-surface-lighter transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setEditingShortcut(null);
                }}
                className="flex-1 px-4 py-2 bg-primary text-white rounded hover:bg-primary-600 transition-colors"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
