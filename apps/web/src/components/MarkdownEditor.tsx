import { useState } from 'react';
import { Button } from '@cinderpath/ui';

interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minHeight?: string;
}

export function MarkdownEditor({
  value,
  onChange,
  placeholder = 'Write your content...',
  minHeight = '200px',
}: MarkdownEditorProps) {
  const [mode, setMode] = useState<'write' | 'preview'>('write');

  const renderMarkdown = (text: string): string => {
    let html = text;

    html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
    html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
    html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');

    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');

    html = html.replace(/`(.*?)`/g, '<code>$1</code>');

    html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" class="text-ember-coral hover:underline">$1</a>');

    html = html.replace(/^- (.*$)/gim, '<li>$1</li>');
    html = html.replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>');

    html = html.replace(/\n/g, '<br>');

    return html;
  };

  return (
    <div className="rounded-lg border border-border bg-surface-base">
      <div className="flex border-b border-border">
        <button
          onClick={() => setMode('write')}
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            mode === 'write'
              ? 'border-b-2 border-ember-coral text-ember-coral'
              : 'text-text-tertiary hover:text-text-primary'
          }`}
        >
          Write
        </button>
        <button
          onClick={() => setMode('preview')}
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            mode === 'preview'
              ? 'border-b-2 border-ember-coral text-ember-coral'
              : 'text-text-tertiary hover:text-text-primary'
          }`}
        >
          Preview
        </button>
        <div className="ml-auto flex items-center gap-2 px-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              const textarea = document.activeElement as HTMLTextAreaElement;
              if (textarea && textarea.tagName === 'TEXTAREA') {
                const start = textarea.selectionStart;
                const end = textarea.selectionEnd;
                const selected = value.substring(start, end);
                onChange(
                  value.substring(0, start) + `**${selected}**` + value.substring(end)
                );
              }
            }}
          >
            <strong>B</strong>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              const textarea = document.activeElement as HTMLTextAreaElement;
              if (textarea && textarea.tagName === 'TEXTAREA') {
                const start = textarea.selectionStart;
                const end = textarea.selectionEnd;
                const selected = value.substring(start, end);
                onChange(value.substring(0, start) + `*${selected}*` + value.substring(end));
              }
            }}
          >
            <em>I</em>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              const textarea = document.activeElement as HTMLTextAreaElement;
              if (textarea && textarea.tagName === 'TEXTAREA') {
                const start = textarea.selectionStart;
                const end = textarea.selectionEnd;
                const selected = value.substring(start, end);
                onChange(
                  value.substring(0, start) + `\`${selected}\`` + value.substring(end)
                );
              }
            }}
          >
            <code>{'<>'}</code>
          </Button>
        </div>
      </div>

      {mode === 'write' ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full resize-none border-0 bg-transparent p-4 text-text-primary placeholder:text-text-tertiary focus:outline-none focus:ring-0"
          style={{ minHeight }}
        />
      ) : (
        <div
          className="prose prose-invert max-w-none p-4 text-text-primary"
          dangerouslySetInnerHTML={{ __html: renderMarkdown(value) }}
        />
      )}

      <div className="border-t border-border px-4 py-2 text-xs text-text-tertiary">
        Markdown supported: **bold**, *italic*, `code`, [links](url), # headers, - lists
      </div>
    </div>
  );
}
