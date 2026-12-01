import React, { useState, useRef, useCallback, useEffect } from 'react';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import Prism from 'prismjs';
import 'prismjs/themes/prism-tomorrow.css';
import 'prismjs/components/prism-typescript';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-java';
import 'prismjs/components/prism-go';
import 'prismjs/components/prism-rust';
import 'prismjs/components/prism-sql';
import 'prismjs/components/prism-json';
import 'prismjs/components/prism-markdown';

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minHeight?: number;
  maxHeight?: number;
  autoFocus?: boolean;
  onImagePaste?: (file: File) => Promise<string>;
  enableSlashCommands?: boolean;
  enableTables?: boolean;
  enableTaskLists?: boolean;
}

interface ToolbarButton {
  icon: string;
  label: string;
  action: () => void;
  shortcut?: string;
}

interface SlashCommand {
  label: string;
  description: string;
  icon: string;
  action: (editor: HTMLTextAreaElement) => void;
}

export function RichTextEditor({
  value,
  onChange,
  placeholder = 'Write something...',
  minHeight = 200,
  maxHeight = 600,
  autoFocus = false,
  onImagePaste,
  enableSlashCommands = true,
  enableTables = true,
  enableTaskLists = true,
}: RichTextEditorProps) {
  const [mode, setMode] = useState<'edit' | 'preview' | 'split'>('edit');
  const [showSlashMenu, setShowSlashMenu] = useState(false);
  const [slashMenuPosition, setSlashMenuPosition] = useState({ top: 0, left: 0 });
  const [filteredCommands, setFilteredCommands] = useState<SlashCommand[]>([]);
  const [selectedCommandIndex, setSelectedCommandIndex] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  const slashCommands: SlashCommand[] = [
    {
      label: 'Heading 1',
      description: 'Large section heading',
      icon: 'H1',
      action: (editor) => insertText(editor, '# ', ''),
    },
    {
      label: 'Heading 2',
      description: 'Medium section heading',
      icon: 'H2',
      action: (editor) => insertText(editor, '## ', ''),
    },
    {
      label: 'Heading 3',
      description: 'Small section heading',
      icon: 'H3',
      action: (editor) => insertText(editor, '### ', ''),
    },
    {
      label: 'Bold',
      description: 'Make text bold',
      icon: 'B',
      action: (editor) => wrapSelection(editor, '**', '**'),
    },
    {
      label: 'Italic',
      description: 'Make text italic',
      icon: 'I',
      action: (editor) => wrapSelection(editor, '_', '_'),
    },
    {
      label: 'Code',
      description: 'Inline code snippet',
      icon: '<>',
      action: (editor) => wrapSelection(editor, '`', '`'),
    },
    {
      label: 'Code Block',
      description: 'Multi-line code block',
      icon: '{}',
      action: (editor) => insertText(editor, '\n```\n', '\n```\n'),
    },
    {
      label: 'Quote',
      description: 'Blockquote',
      icon: '❝',
      action: (editor) => insertText(editor, '> ', ''),
    },
    {
      label: 'Bullet List',
      description: 'Unordered list',
      icon: '•',
      action: (editor) => insertText(editor, '- ', ''),
    },
    {
      label: 'Numbered List',
      description: 'Ordered list',
      icon: '1.',
      action: (editor) => insertText(editor, '1. ', ''),
    },
    {
      label: 'Task List',
      description: 'Checklist item',
      icon: '☐',
      action: (editor) => insertText(editor, '- [ ] ', ''),
    },
    {
      label: 'Link',
      description: 'Insert a link',
      icon: '🔗',
      action: (editor) => insertText(editor, '[', '](url)'),
    },
    {
      label: 'Image',
      description: 'Insert an image',
      icon: '🖼️',
      action: (editor) => insertText(editor, '![alt](', ')'),
    },
    {
      label: 'Table',
      description: '3x3 table',
      icon: '⊞',
      action: (editor) => insertText(
        editor,
        '\n| Column 1 | Column 2 | Column 3 |\n|----------|----------|----------|\n| Cell 1   | Cell 2   | Cell 3   |\n| Cell 4   | Cell 5   | Cell 6   |\n',
        ''
      ),
    },
    {
      label: 'Horizontal Rule',
      description: 'Divider line',
      icon: '—',
      action: (editor) => insertText(editor, '\n---\n', ''),
    },
  ];

  const toolbarButtons: ToolbarButton[] = [
    {
      icon: 'B',
      label: 'Bold',
      action: () => wrapSelection(textareaRef.current!, '**', '**'),
      shortcut: 'Ctrl+B',
    },
    {
      icon: 'I',
      label: 'Italic',
      action: () => wrapSelection(textareaRef.current!, '_', '_'),
      shortcut: 'Ctrl+I',
    },
    {
      icon: 'S',
      label: 'Strikethrough',
      action: () => wrapSelection(textareaRef.current!, '~~', '~~'),
    },
    {
      icon: '<>',
      label: 'Inline Code',
      action: () => wrapSelection(textareaRef.current!, '`', '`'),
      shortcut: 'Ctrl+`',
    },
    {
      icon: '{}',
      label: 'Code Block',
      action: () => insertText(textareaRef.current!, '\n```\n', '\n```\n'),
    },
    {
      icon: 'H1',
      label: 'Heading 1',
      action: () => insertText(textareaRef.current!, '# ', ''),
    },
    {
      icon: 'H2',
      label: 'Heading 2',
      action: () => insertText(textareaRef.current!, '## ', ''),
    },
    {
      icon: 'H3',
      label: 'Heading 3',
      action: () => insertText(textareaRef.current!, '### ', ''),
    },
    {
      icon: '•',
      label: 'Bullet List',
      action: () => insertText(textareaRef.current!, '- ', ''),
    },
    {
      icon: '1.',
      label: 'Numbered List',
      action: () => insertText(textareaRef.current!, '1. ', ''),
    },
    {
      icon: '☐',
      label: 'Task List',
      action: () => insertText(textareaRef.current!, '- [ ] ', ''),
    },
    {
      icon: '❝',
      label: 'Quote',
      action: () => insertText(textareaRef.current!, '> ', ''),
    },
    {
      icon: '🔗',
      label: 'Link',
      action: () => {
        const url = prompt('Enter URL:');
        if (url) {
          wrapSelection(textareaRef.current!, `[`, `](${url})`);
        }
      },
      shortcut: 'Ctrl+K',
    },
    {
      icon: '—',
      label: 'Horizontal Rule',
      action: () => insertText(textareaRef.current!, '\n---\n', ''),
    },
  ];

  if (enableTables) {
    toolbarButtons.push({
      icon: '⊞',
      label: 'Table',
      action: () => insertText(
        textareaRef.current!,
        '\n| Column 1 | Column 2 | Column 3 |\n|----------|----------|----------|\n| Cell 1   | Cell 2   | Cell 3   |\n',
        ''
      ),
    });
  }

  function insertText(editor: HTMLTextAreaElement | null, before: string, after: string) {
    if (!editor) return;

    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    const text = editor.value;
    const selectedText = text.substring(start, end);

    const newText = text.substring(0, start) + before + selectedText + after + text.substring(end);
    onChange(newText);

    setTimeout(() => {
      editor.focus();
      editor.setSelectionRange(
        start + before.length,
        start + before.length + selectedText.length
      );
    }, 0);
  }

  function wrapSelection(editor: HTMLTextAreaElement | null, prefix: string, suffix: string) {
    if (!editor) return;

    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    const text = editor.value;
    const selectedText = text.substring(start, end);

    const newText = text.substring(0, start) + prefix + selectedText + suffix + text.substring(end);
    onChange(newText);

    setTimeout(() => {
      editor.focus();
      editor.setSelectionRange(
        start + prefix.length,
        start + prefix.length + selectedText.length
      );
    }, 0);
  }

  const handlePaste = useCallback(
    async (e: React.ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items || !onImagePaste) return;

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.type.indexOf('image') !== -1) {
          e.preventDefault();
          const file = item.getAsFile();
          if (file) {
            try {
              const url = await onImagePaste(file);
              insertText(textareaRef.current, `![Image](${url})`, '');
            } catch (error) {
              console.error('Failed to upload image:', error);
            }
          }
        }
      }
    },
    [onImagePaste]
  );

  const handleInput = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const newValue = e.target.value;
      onChange(newValue);

      if (!enableSlashCommands) return;

      const cursorPosition = e.target.selectionStart;
      const textBeforeCursor = newValue.substring(0, cursorPosition);
      const lastSlashIndex = textBeforeCursor.lastIndexOf('/');

      if (lastSlashIndex !== -1) {
        const afterSlash = textBeforeCursor.substring(lastSlashIndex + 1);
        const beforeSlash = textBeforeCursor.substring(lastSlashIndex - 1, lastSlashIndex);

        if ((beforeSlash === '\n' || beforeSlash === '' || lastSlashIndex === 0) && !afterSlash.includes('\n')) {
          const rect = e.target.getBoundingClientRect();
          const lineHeight = 20;
          const lines = textBeforeCursor.split('\n').length;
          
          setSlashMenuPosition({
            top: rect.top + (lines * lineHeight),
            left: rect.left + 20,
          });

          const filtered = slashCommands.filter(cmd =>
            cmd.label.toLowerCase().includes(afterSlash.toLowerCase()) ||
            cmd.description.toLowerCase().includes(afterSlash.toLowerCase())
          );
          
          setFilteredCommands(filtered);
          setShowSlashMenu(filtered.length > 0);
          setSelectedCommandIndex(0);
        } else {
          setShowSlashMenu(false);
        }
      } else {
        setShowSlashMenu(false);
      }
    },
    [onChange, enableSlashCommands, slashCommands]
  );

  const executeSlashCommand = useCallback(
    (command: SlashCommand) => {
      if (!textareaRef.current) return;

      const cursorPosition = textareaRef.current.selectionStart;
      const textBeforeCursor = value.substring(0, cursorPosition);
      const lastSlashIndex = textBeforeCursor.lastIndexOf('/');
      const textAfterCursor = value.substring(cursorPosition);

      const newValue = value.substring(0, lastSlashIndex) + textAfterCursor;
      onChange(newValue);

      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.focus();
          textareaRef.current.setSelectionRange(lastSlashIndex, lastSlashIndex);
          command.action(textareaRef.current);
        }
      }, 0);

      setShowSlashMenu(false);
    },
    [value, onChange]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (showSlashMenu) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          setSelectedCommandIndex(prev =>
            prev < filteredCommands.length - 1 ? prev + 1 : 0
          );
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          setSelectedCommandIndex(prev =>
            prev > 0 ? prev - 1 : filteredCommands.length - 1
          );
        } else if (e.key === 'Enter' || e.key === 'Tab') {
          e.preventDefault();
          executeSlashCommand(filteredCommands[selectedCommandIndex]);
        } else if (e.key === 'Escape') {
          e.preventDefault();
          setShowSlashMenu(false);
        }
        return;
      }

      if (e.ctrlKey || e.metaKey) {
        if (e.key === 'b') {
          e.preventDefault();
          wrapSelection(textareaRef.current, '**', '**');
        } else if (e.key === 'i') {
          e.preventDefault();
          wrapSelection(textareaRef.current, '_', '_');
        } else if (e.key === 'k') {
          e.preventDefault();
          const url = prompt('Enter URL:');
          if (url) {
            wrapSelection(textareaRef.current, `[`, `](${url})`);
          }
        } else if (e.key === '`') {
          e.preventDefault();
          wrapSelection(textareaRef.current, '`', '`');
        }
      }

      if (e.key === 'Tab') {
        e.preventDefault();
        insertText(textareaRef.current, '  ', '');
      }
    },
    [showSlashMenu, filteredCommands, selectedCommandIndex, executeSlashCommand]
  );

  const renderPreview = useCallback(() => {
    if (!value) return '<p class="text-ink-400">Nothing to preview</p>';

    const renderer = new marked.Renderer();
    
    renderer.code = (code, language) => {
      const validLanguage = language && Prism.languages[language] ? language : 'plaintext';
      const highlighted = validLanguage !== 'plaintext' 
        ? Prism.highlight(code, Prism.languages[validLanguage], validLanguage)
        : code;
      
      return `<pre class="language-${validLanguage}"><code class="language-${validLanguage}">${highlighted}</code></pre>`;
    };

    renderer.checkbox = (checked) => {
      return `<input type="checkbox" ${checked ? 'checked' : ''} disabled />`;
    };

    renderer.table = (header, body) => {
      return `<table class="min-w-full divide-y divide-ink-600"><thead class="bg-surface-light">${header}</thead><tbody class="divide-y divide-ink-700">${body}</tbody></table>`;
    };

    marked.setOptions({
      renderer,
      breaks: true,
      gfm: true,
    });

    const html = marked.parse(value) as string;
    return DOMPurify.sanitize(html);
  }, [value]);

  useEffect(() => {
    if (previewRef.current && (mode === 'preview' || mode === 'split')) {
      previewRef.current.innerHTML = renderPreview();
    }
  }, [value, mode, renderPreview]);

  useEffect(() => {
    if (autoFocus && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [autoFocus]);

  return (
    <div className="flex flex-col border border-ink-600 rounded-lg bg-surface overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2 bg-surface-light border-b border-ink-600">
        <div className="flex items-center gap-1 overflow-x-auto">
          {toolbarButtons.map((button, index) => (
            <button
              key={index}
              onClick={button.action}
              className="p-2 hover:bg-surface-lighter rounded text-ink-200 hover:text-ink-50 transition-colors min-w-[32px] flex items-center justify-center text-sm font-semibold"
              title={`${button.label}${button.shortcut ? ` (${button.shortcut})` : ''}`}
            >
              {button.icon}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 ml-4">
          <button
            onClick={() => setMode('edit')}
            className={`px-3 py-1 rounded text-sm transition-colors ${
              mode === 'edit'
                ? 'bg-primary text-white'
                : 'text-ink-300 hover:text-ink-100'
            }`}
          >
            Edit
          </button>
          <button
            onClick={() => setMode('split')}
            className={`px-3 py-1 rounded text-sm transition-colors ${
              mode === 'split'
                ? 'bg-primary text-white'
                : 'text-ink-300 hover:text-ink-100'
            }`}
          >
            Split
          </button>
          <button
            onClick={() => setMode('preview')}
            className={`px-3 py-1 rounded text-sm transition-colors ${
              mode === 'preview'
                ? 'bg-primary text-white'
                : 'text-ink-300 hover:text-ink-100'
            }`}
          >
            Preview
          </button>
        </div>
      </div>

      <div className="flex" style={{ minHeight, maxHeight }}>
        {(mode === 'edit' || mode === 'split') && (
          <textarea
            ref={textareaRef}
            value={value}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder={placeholder}
            className={`flex-1 p-4 bg-surface text-ink-100 resize-none focus:outline-none font-mono text-sm ${
              mode === 'split' ? 'border-r border-ink-600' : ''
            }`}
            style={{
              minHeight,
              maxHeight,
            }}
          />
        )}

        {(mode === 'preview' || mode === 'split') && (
          <div
            ref={previewRef}
            className="flex-1 p-4 bg-ink-900 text-ink-100 overflow-auto prose prose-invert max-w-none prose-headings:text-ink-50 prose-p:text-ink-200 prose-a:text-primary prose-code:text-accent prose-pre:bg-surface prose-table:text-ink-200"
            style={{
              minHeight,
              maxHeight,
            }}
          />
        )}
      </div>

      {enableSlashCommands && showSlashMenu && (
        <div
          className="fixed z-50 bg-surface border border-ink-600 rounded-lg shadow-xl overflow-hidden"
          style={{
            top: slashMenuPosition.top,
            left: slashMenuPosition.left,
            width: 300,
          }}
        >
          {filteredCommands.map((command, index) => (
            <button
              key={index}
              onClick={() => executeSlashCommand(command)}
              className={`w-full px-4 py-2 text-left hover:bg-surface-lighter transition-colors flex items-center gap-3 ${
                index === selectedCommandIndex ? 'bg-surface-lighter' : ''
              }`}
            >
              <span className="text-lg">{command.icon}</span>
              <div className="flex-1">
                <div className="text-sm font-medium text-ink-100">{command.label}</div>
                <div className="text-xs text-ink-400">{command.description}</div>
              </div>
            </button>
          ))}
        </div>
      )}

      <div className="px-3 py-2 bg-surface-light border-t border-ink-600 text-xs text-ink-400 flex items-center justify-between">
        <span>
          Markdown supported • {enableSlashCommands && 'Type / for commands • '}
          {value.length} characters
        </span>
        <div className="flex items-center gap-4">
          <span>Ctrl+B: Bold</span>
          <span>Ctrl+I: Italic</span>
          <span>Ctrl+K: Link</span>
        </div>
      </div>
    </div>
  );
}
