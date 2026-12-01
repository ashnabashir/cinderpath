import { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { UserAvatar } from './UserAvatar';

interface User {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
}

interface MentionAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  onMention?: (userId: string, userName: string) => void;
  placeholder?: string;
  className?: string;
}

export function MentionAutocomplete({
  value,
  onChange,
  onMention,
  placeholder,
  className = '',
}: MentionAutocompleteProps) {
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [mentionQuery, setMentionQuery] = useState('');
  const [cursorPosition, setCursorPosition] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const { data: usersData } = useQuery({
    queryKey: ['search', 'users', mentionQuery],
    queryFn: () =>
      api.get<{ users: User[] }>('/search/users', {
        params: { q: mentionQuery, limit: 5 },
      }),
    enabled: showSuggestions && mentionQuery.length > 0,
  });

  const users = usersData?.users || [];

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const handleInput = () => {
      const cursorPos = textarea.selectionStart;
      const textBeforeCursor = value.substring(0, cursorPos);
      const lastAtIndex = textBeforeCursor.lastIndexOf('@');

      if (lastAtIndex !== -1) {
        const textAfterAt = textBeforeCursor.substring(lastAtIndex + 1);

        if (!textAfterAt.includes(' ') && textAfterAt.length <= 20) {
          setMentionQuery(textAfterAt);
          setShowSuggestions(true);
          setCursorPosition(cursorPos);
          return;
        }
      }

      setShowSuggestions(false);
      setMentionQuery('');
    };

    textarea.addEventListener('input', handleInput);
    return () => textarea.removeEventListener('input', handleInput);
  }, [value]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [users]);

  const insertMention = (user: User) => {
    if (!textareaRef.current) return;

    const cursorPos = cursorPosition;
    const textBeforeCursor = value.substring(0, cursorPos);
    const lastAtIndex = textBeforeCursor.lastIndexOf('@');
    const textAfterCursor = value.substring(cursorPos);

    const newValue =
      value.substring(0, lastAtIndex) +
      `@[${user.name}](${user.id})` +
      textAfterCursor;

    onChange(newValue);
    setShowSuggestions(false);
    setMentionQuery('');

    if (onMention) {
      onMention(user.id, user.name);
    }

    setTimeout(() => {
      if (textareaRef.current) {
        const newCursorPos = lastAtIndex + `@[${user.name}](${user.id})`.length;
        textareaRef.current.setSelectionRange(newCursorPos, newCursorPos);
        textareaRef.current.focus();
      }
    }, 0);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!showSuggestions || users.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((i) => Math.min(i + 1, users.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      insertMention(users[selectedIndex]);
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
      setMentionQuery('');
    }
  };

  return (
    <div className="relative">
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className={className}
      />

      {showSuggestions && users.length > 0 && (
        <div className="absolute z-50 mt-1 w-64 rounded-lg border border-border bg-surface-elevated py-1 shadow-lg">
          {users.map((user, index) => (
            <button
              key={user.id}
              onClick={() => insertMention(user)}
              className={`flex w-full items-center gap-3 px-3 py-2 text-left transition-colors ${
                index === selectedIndex
                  ? 'bg-ember-coral text-white'
                  : 'text-text-primary hover:bg-surface-hover'
              }`}
            >
              <UserAvatar user={user} size="sm" />
              <div className="flex-1 overflow-hidden">
                <div className="truncate font-medium">{user.name}</div>
                <div className="truncate text-xs opacity-75">{user.email}</div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
