import { useEffect, useCallback, useState } from 'react';

export interface KeyBinding {
  key: string;
  ctrl?: boolean;
  alt?: boolean;
  shift?: boolean;
  meta?: boolean;
  description: string;
  category: string;
  action: (event: KeyboardEvent) => void;
  enabled?: boolean;
}

export interface ShortcutCategory {
  name: string;
  icon: string;
  shortcuts: KeyBinding[];
}

export type KeyboardMode = 'normal' | 'vim' | 'emacs';

class KeyboardShortcutManager {
  private shortcuts: Map<string, KeyBinding> = new Map();
  private mode: KeyboardMode = 'normal';
  private customBindings: Map<string, KeyBinding> = new Map();
  private enabled = true;
  private listeners: Array<() => void> = [];

  constructor() {
    if (typeof window !== 'undefined') {
      this.loadCustomBindings();
      window.addEventListener('keydown', this.handleKeyDown);
    }
  }

  private getKeyString(event: KeyboardEvent): string {
    const parts: string[] = [];
    if (event.ctrlKey) parts.push('ctrl');
    if (event.altKey) parts.push('alt');
    if (event.shiftKey) parts.push('shift');
    if (event.metaKey) parts.push('meta');
    parts.push(event.key.toLowerCase());
    return parts.join('+');
  }

  private getBindingKey(binding: KeyBinding): string {
    const parts: string[] = [];
    if (binding.ctrl) parts.push('ctrl');
    if (binding.alt) parts.push('alt');
    if (binding.shift) parts.push('shift');
    if (binding.meta) parts.push('meta');
    parts.push(binding.key.toLowerCase());
    return parts.join('+');
  }

  private handleKeyDown = (event: KeyboardEvent) => {
    if (!this.enabled) return;

    const target = event.target as HTMLElement;
    const isInput = target.tagName === 'INPUT' || 
                    target.tagName === 'TEXTAREA' || 
                    target.isContentEditable;

    const keyString = this.getKeyString(event);
    const customBinding = this.customBindings.get(keyString);
    const defaultBinding = this.shortcuts.get(keyString);
    const binding = customBinding || defaultBinding;

    if (binding && binding.enabled !== false) {
      if (isInput && !binding.ctrl && !binding.meta && !binding.alt) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      binding.action(event);
    }
  };

  register(binding: KeyBinding): () => void {
    const key = this.getBindingKey(binding);
    this.shortcuts.set(key, binding);
    this.notifyListeners();

    return () => {
      this.shortcuts.delete(key);
      this.notifyListeners();
    };
  }

  registerMultiple(bindings: KeyBinding[]): () => void {
    const unregisterFns = bindings.map(b => this.register(b));
    return () => unregisterFns.forEach(fn => fn());
  }

  unregister(key: string) {
    this.shortcuts.delete(key);
    this.customBindings.delete(key);
    this.notifyListeners();
  }

  customize(shortcutKey: string, newBinding: Partial<KeyBinding>) {
    const existing = this.shortcuts.get(shortcutKey);
    if (!existing) return;

    const customBinding: KeyBinding = {
      ...existing,
      ...newBinding,
    };

    const newKey = this.getBindingKey(customBinding);
    this.customBindings.set(newKey, customBinding);
    this.saveCustomBindings();
    this.notifyListeners();
  }

  reset() {
    this.customBindings.clear();
    localStorage.removeItem('keyboard-shortcuts-custom');
    this.notifyListeners();
  }

  setMode(mode: KeyboardMode) {
    this.mode = mode;
    this.notifyListeners();
  }

  getMode(): KeyboardMode {
    return this.mode;
  }

  enable() {
    this.enabled = true;
  }

  disable() {
    this.enabled = false;
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  getAll(): KeyBinding[] {
    const all = new Map<string, KeyBinding>();
    
    this.shortcuts.forEach((binding, key) => {
      all.set(key, binding);
    });

    this.customBindings.forEach((binding, key) => {
      all.set(key, binding);
    });

    return Array.from(all.values());
  }

  getByCategory(): ShortcutCategory[] {
    const categoryMap = new Map<string, KeyBinding[]>();
    
    this.getAll().forEach(binding => {
      const existing = categoryMap.get(binding.category) || [];
      categoryMap.set(binding.category, [...existing, binding]);
    });

    const categories: ShortcutCategory[] = [
      { name: 'Navigation', icon: '🧭', shortcuts: categoryMap.get('navigation') || [] },
      { name: 'Actions', icon: '⚡', shortcuts: categoryMap.get('actions') || [] },
      { name: 'Selection', icon: '✓', shortcuts: categoryMap.get('selection') || [] },
      { name: 'Editing', icon: '✏️', shortcuts: categoryMap.get('editing') || [] },
      { name: 'View', icon: '👁️', shortcuts: categoryMap.get('view') || [] },
      { name: 'Search', icon: '🔍', shortcuts: categoryMap.get('search') || [] },
    ];

    return categories.filter(cat => cat.shortcuts.length > 0);
  }

  private saveCustomBindings() {
    const data: any[] = [];
    this.customBindings.forEach((binding, key) => {
      data.push({
        key,
        binding: {
          key: binding.key,
          ctrl: binding.ctrl,
          alt: binding.alt,
          shift: binding.shift,
          meta: binding.meta,
          description: binding.description,
          category: binding.category,
        },
      });
    });
    localStorage.setItem('keyboard-shortcuts-custom', JSON.stringify(data));
  }

  private loadCustomBindings() {
    try {
      const data = localStorage.getItem('keyboard-shortcuts-custom');
      if (data) {
        const bindings = JSON.parse(data);
        bindings.forEach(({ key, binding }: any) => {
          if (this.shortcuts.has(key)) {
            const original = this.shortcuts.get(key)!;
            this.customBindings.set(key, {
              ...binding,
              action: original.action,
            });
          }
        });
      }
    } catch (error) {
      console.error('Failed to load custom key bindings:', error);
    }
  }

  subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  private notifyListeners() {
    this.listeners.forEach(listener => listener());
  }

  destroy() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', this.handleKeyDown);
    }
    this.shortcuts.clear();
    this.customBindings.clear();
    this.listeners = [];
  }
}

export const shortcutManager = new KeyboardShortcutManager();

export function useKeyboardShortcut(binding: KeyBinding) {
  useEffect(() => {
    const unregister = shortcutManager.register(binding);
    return unregister;
  }, [binding.key, binding.ctrl, binding.alt, binding.shift, binding.meta]);
}

export function useKeyboardShortcuts(bindings: KeyBinding[]) {
  useEffect(() => {
    const unregister = shortcutManager.registerMultiple(bindings);
    return unregister;
  }, [bindings]);
}

export function useVimNavigation(options: {
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onMoveLeft?: () => void;
  onMoveRight?: () => void;
  onSelect?: () => void;
  onEscape?: () => void;
  enabled?: boolean;
}) {
  const { 
    onMoveUp, 
    onMoveDown, 
    onMoveLeft, 
    onMoveRight, 
    onSelect, 
    onEscape,
    enabled = true,
  } = options;

  useEffect(() => {
    if (!enabled) return;

    const bindings: KeyBinding[] = [
      {
        key: 'j',
        description: 'Move down',
        category: 'navigation',
        action: () => onMoveDown?.(),
      },
      {
        key: 'k',
        description: 'Move up',
        category: 'navigation',
        action: () => onMoveUp?.(),
      },
      {
        key: 'h',
        description: 'Move left',
        category: 'navigation',
        action: () => onMoveLeft?.(),
      },
      {
        key: 'l',
        description: 'Move right',
        category: 'navigation',
        action: () => onMoveRight?.(),
      },
      {
        key: 'Enter',
        description: 'Select',
        category: 'actions',
        action: () => onSelect?.(),
      },
      {
        key: 'Escape',
        description: 'Cancel',
        category: 'actions',
        action: () => onEscape?.(),
      },
    ].filter(b => {
      if (b.key === 'j' && !onMoveDown) return false;
      if (b.key === 'k' && !onMoveUp) return false;
      if (b.key === 'h' && !onMoveLeft) return false;
      if (b.key === 'l' && !onMoveRight) return false;
      if (b.key === 'Enter' && !onSelect) return false;
      if (b.key === 'Escape' && !onEscape) return false;
      return true;
    });

    const unregister = shortcutManager.registerMultiple(bindings);
    return unregister;
  }, [enabled, onMoveUp, onMoveDown, onMoveLeft, onMoveRight, onSelect, onEscape]);
}

export function useGlobalShortcuts(options: {
  onSearch?: () => void;
  onCreate?: () => void;
  onToggleSidebar?: () => void;
  onToggleTheme?: () => void;
  onShowHelp?: () => void;
  onShowNotifications?: () => void;
  onGoToDashboard?: () => void;
  onGoToIssues?: () => void;
  onGoToProjects?: () => void;
}) {
  const bindings: KeyBinding[] = [];

  if (options.onSearch) {
    bindings.push({
      key: '/',
      description: 'Focus search',
      category: 'search',
      action: (e) => {
        e.preventDefault();
        options.onSearch!();
      },
    });
    bindings.push({
      key: 'k',
      ctrl: true,
      description: 'Open command palette',
      category: 'search',
      action: options.onSearch,
    });
  }

  if (options.onCreate) {
    bindings.push({
      key: 'c',
      description: 'Create new issue',
      category: 'actions',
      action: options.onCreate,
    });
  }

  if (options.onToggleSidebar) {
    bindings.push({
      key: 'b',
      ctrl: true,
      description: 'Toggle sidebar',
      category: 'view',
      action: options.onToggleSidebar,
    });
  }

  if (options.onToggleTheme) {
    bindings.push({
      key: 't',
      ctrl: true,
      description: 'Toggle theme',
      category: 'view',
      action: options.onToggleTheme,
    });
  }

  if (options.onShowHelp) {
    bindings.push({
      key: '?',
      shift: true,
      description: 'Show keyboard shortcuts',
      category: 'navigation',
      action: options.onShowHelp,
    });
  }

  if (options.onShowNotifications) {
    bindings.push({
      key: 'n',
      ctrl: true,
      description: 'Open notifications',
      category: 'navigation',
      action: options.onShowNotifications,
    });
  }

  if (options.onGoToDashboard) {
    bindings.push({
      key: 'd',
      ctrl: true,
      description: 'Go to dashboard',
      category: 'navigation',
      action: options.onGoToDashboard,
    });
  }

  if (options.onGoToIssues) {
    bindings.push({
      key: 'i',
      ctrl: true,
      description: 'Go to issues',
      category: 'navigation',
      action: options.onGoToIssues,
    });
  }

  if (options.onGoToProjects) {
    bindings.push({
      key: 'p',
      ctrl: true,
      description: 'Go to projects',
      category: 'navigation',
      action: options.onGoToProjects,
    });
  }

  useKeyboardShortcuts(bindings);
}

export function useShortcutManager() {
  const [, forceUpdate] = useState({});

  useEffect(() => {
    const unsubscribe = shortcutManager.subscribe(() => {
      forceUpdate({});
    });
    return unsubscribe;
  }, []);

  return {
    shortcuts: shortcutManager.getAll(),
    categories: shortcutManager.getByCategory(),
    mode: shortcutManager.getMode(),
    enabled: shortcutManager.isEnabled(),
    customize: (key: string, binding: Partial<KeyBinding>) => 
      shortcutManager.customize(key, binding),
    reset: () => shortcutManager.reset(),
    setMode: (mode: KeyboardMode) => shortcutManager.setMode(mode),
    enable: () => shortcutManager.enable(),
    disable: () => shortcutManager.disable(),
  };
}
