import { describe, it, expect } from 'vitest';
import {
  validateEmail,
  validateUrl,
  validateSlug,
  sanitizeHtml,
  truncate,
} from '../validation';

describe('validation utilities', () => {
  describe('validateEmail', () => {
    it('should validate correct email', () => {
      expect(validateEmail('test@example.com')).toBe(true);
      expect(validateEmail('user+tag@domain.co.uk')).toBe(true);
      expect(validateEmail('first.last@company.com')).toBe(true);
    });

    it('should reject invalid email', () => {
      expect(validateEmail('invalid')).toBe(false);
      expect(validateEmail('invalid@')).toBe(false);
      expect(validateEmail('@example.com')).toBe(false);
      expect(validateEmail('test@')).toBe(false);
      expect(validateEmail('')).toBe(false);
    });
  });

  describe('validateUrl', () => {
    it('should validate correct URL', () => {
      expect(validateUrl('https://example.com')).toBe(true);
      expect(validateUrl('http://localhost:3000')).toBe(true);
      expect(validateUrl('https://example.com/path?query=value')).toBe(true);
    });

    it('should reject invalid URL', () => {
      expect(validateUrl('not-a-url')).toBe(false);
      expect(validateUrl('example.com')).toBe(false);
      expect(validateUrl('')).toBe(false);
    });
  });

  describe('validateSlug', () => {
    it('should validate correct slug', () => {
      expect(validateSlug('my-slug')).toBe(true);
      expect(validateSlug('slug-123')).toBe(true);
      expect(validateSlug('valid-slug-name')).toBe(true);
    });

    it('should reject invalid slug', () => {
      expect(validateSlug('Invalid Slug')).toBe(false);
      expect(validateSlug('slug_with_underscore')).toBe(false);
      expect(validateSlug('UPPERCASE')).toBe(false);
      expect(validateSlug('slug with spaces')).toBe(false);
    });
  });

  describe('sanitizeHtml', () => {
    it('should escape HTML characters', () => {
      expect(sanitizeHtml('<script>alert("xss")</script>')).toBe(
        '&lt;script&gt;alert(&quot;xss&quot;)&lt;&#x2F;script&gt;'
      );
      expect(sanitizeHtml('<div>content</div>')).toBe('&lt;div&gt;content&lt;&#x2F;div&gt;');
      expect(sanitizeHtml("it's a test")).toBe('it&#x27;s a test');
    });

    it('should handle empty string', () => {
      expect(sanitizeHtml('')).toBe('');
    });
  });

  describe('truncate', () => {
    it('should truncate long strings', () => {
      const longString = 'This is a very long string that should be truncated';
      expect(truncate(longString, 20)).toBe('This is a very long ...');
    });

    it('should not truncate short strings', () => {
      const shortString = 'Short';
      expect(truncate(shortString, 20)).toBe('Short');
    });

    it('should handle exact length', () => {
      const exactString = '12345';
      expect(truncate(exactString, 5)).toBe('12345');
    });
  });
});
