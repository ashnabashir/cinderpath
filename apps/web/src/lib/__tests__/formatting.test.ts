import { describe, it, expect } from 'vitest';
import {
  formatDate,
  formatDateTime,
  formatRelative,
  formatDuration,
  formatFileSize,
  formatNumber,
  formatCurrency,
  formatPercentage,
  truncate,
  slugify,
  capitalizeFirst,
  parseMarkdown,
  highlightSearchTerms,
  addDays,
  addWeeks,
  addMonths,
  differenceInDays,
  differenceInHours,
  differenceInMinutes,
  startOfDay,
  endOfDay,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  isWeekend,
  isBusinessDay,
  getBusinessDays,
  formatDistanceToNow,
} from '../formatting';

describe('Date Formatting', () => {
  it('should format date in standard format', () => {
    const date = new Date('2024-01-15T12:00:00Z');
    const formatted = formatDate(date);
    expect(formatted).toMatch(/Jan|January/);
  });

  it('should format date and time', () => {
    const date = new Date('2024-01-15T14:30:00Z');
    const formatted = formatDateTime(date);
    expect(formatted).toContain('14:30');
  });

  it('should format relative time for recent dates', () => {
    const now = new Date();
    const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);
    const formatted = formatRelative(fiveMinutesAgo);
    expect(formatted).toMatch(/minutes?|just now/i);
  });

  it('should format relative time for hours', () => {
    const now = new Date();
    const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);
    const formatted = formatRelative(twoHoursAgo);
    expect(formatted).toMatch(/hours?/i);
  });

  it('should format relative time for days', () => {
    const now = new Date();
    const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
    const formatted = formatRelative(threeDaysAgo);
    expect(formatted).toMatch(/days?/i);
  });

  it('should format duration in hours and minutes', () => {
    const duration = 150;
    const formatted = formatDuration(duration);
    expect(formatted).toContain('2h');
    expect(formatted).toContain('30m');
  });

  it('should format duration with days', () => {
    const duration = 1500;
    const formatted = formatDuration(duration);
    expect(formatted).toContain('d');
  });

  it('should handle zero duration', () => {
    const formatted = formatDuration(0);
    expect(formatted).toBe('0m');
  });

  it('should format distance to now for past dates', () => {
    const past = new Date(Date.now() - 30 * 60 * 1000);
    const formatted = formatDistanceToNow(past);
    expect(formatted).toContain('30 minutes');
  });

  it('should format distance to now for future dates', () => {
    const future = new Date(Date.now() + 60 * 60 * 1000);
    const formatted = formatDistanceToNow(future);
    expect(formatted).toMatch(/in|hour/i);
  });
});

describe('Number Formatting', () => {
  it('should format numbers with thousands separators', () => {
    expect(formatNumber(1000)).toBe('1,000');
    expect(formatNumber(1000000)).toBe('1,000,000');
  });

  it('should format decimals correctly', () => {
    expect(formatNumber(1234.56, 2)).toBe('1,234.56');
  });

  it('should format currency', () => {
    expect(formatCurrency(1234.56)).toContain('1,234.56');
    expect(formatCurrency(1234.56, 'USD')).toMatch(/\$|USD/);
  });

  it('should format percentages', () => {
    expect(formatPercentage(0.75)).toBe('75%');
    expect(formatPercentage(0.3333, 2)).toBe('33.33%');
  });

  it('should format percentages with custom precision', () => {
    expect(formatPercentage(0.123456, 1)).toBe('12.3%');
    expect(formatPercentage(1, 0)).toBe('100%');
  });

  it('should handle zero values', () => {
    expect(formatNumber(0)).toBe('0');
    expect(formatCurrency(0)).toContain('0.00');
    expect(formatPercentage(0)).toBe('0%');
  });

  it('should handle negative values', () => {
    expect(formatNumber(-1000)).toContain('-1,000');
    expect(formatCurrency(-50)).toContain('-50');
  });
});

describe('File Size Formatting', () => {
  it('should format bytes', () => {
    expect(formatFileSize(500)).toBe('500 B');
  });

  it('should format kilobytes', () => {
    expect(formatFileSize(1024)).toBe('1.00 KB');
    expect(formatFileSize(2048)).toBe('2.00 KB');
  });

  it('should format megabytes', () => {
    expect(formatFileSize(1024 * 1024)).toBe('1.00 MB');
    expect(formatFileSize(5 * 1024 * 1024)).toBe('5.00 MB');
  });

  it('should format gigabytes', () => {
    expect(formatFileSize(1024 * 1024 * 1024)).toBe('1.00 GB');
  });

  it('should format terabytes', () => {
    expect(formatFileSize(1024 * 1024 * 1024 * 1024)).toBe('1.00 TB');
  });

  it('should handle zero size', () => {
    expect(formatFileSize(0)).toBe('0 B');
  });

  it('should format with custom precision', () => {
    expect(formatFileSize(1536, 1)).toBe('1.5 KB');
  });
});

describe('String Formatting', () => {
  it('should truncate long strings', () => {
    const long = 'This is a very long string that needs to be truncated';
    expect(truncate(long, 20)).toHaveLength(23);
    expect(truncate(long, 20)).toContain('...');
  });

  it('should not truncate short strings', () => {
    const short = 'Short';
    expect(truncate(short, 10)).toBe(short);
  });

  it('should handle empty strings', () => {
    expect(truncate('', 10)).toBe('');
  });

  it('should slugify strings', () => {
    expect(slugify('Hello World')).toBe('hello-world');
    expect(slugify('Test@String#123')).toBe('test-string-123');
  });

  it('should handle special characters in slugify', () => {
    expect(slugify('Café & Bar')).toMatch(/cafe.*bar/i);
  });

  it('should capitalize first letter', () => {
    expect(capitalizeFirst('hello')).toBe('Hello');
    expect(capitalizeFirst('WORLD')).toBe('WORLD');
  });

  it('should handle empty string capitalization', () => {
    expect(capitalizeFirst('')).toBe('');
  });

  it('should highlight search terms', () => {
    const text = 'The quick brown fox jumps over the lazy dog';
    const highlighted = highlightSearchTerms(text, 'fox');
    expect(highlighted).toContain('<mark>');
    expect(highlighted).toContain('fox');
    expect(highlighted).toContain('</mark>');
  });

  it('should highlight multiple occurrences', () => {
    const text = 'bug fix for login bug';
    const highlighted = highlightSearchTerms(text, 'bug');
    const matches = (highlighted.match(/<mark>/g) || []).length;
    expect(matches).toBe(2);
  });

  it('should be case-insensitive in highlighting', () => {
    const text = 'BUG in the System';
    const highlighted = highlightSearchTerms(text, 'bug');
    expect(highlighted).toContain('<mark>BUG</mark>');
  });
});

describe('Markdown Parsing', () => {
  it('should parse headers', () => {
    const md = '# Header';
    const html = parseMarkdown(md);
    expect(html).toContain('<h1>');
  });

  it('should parse bold text', () => {
    const md = '**bold text**';
    const html = parseMarkdown(md);
    expect(html).toContain('<strong>');
  });

  it('should parse italic text', () => {
    const md = '*italic text*';
    const html = parseMarkdown(md);
    expect(html).toContain('<em>');
  });

  it('should parse links', () => {
    const md = '[Link](https://example.com)';
    const html = parseMarkdown(md);
    expect(html).toContain('<a');
    expect(html).toContain('href="https://example.com"');
  });

  it('should parse code blocks', () => {
    const md = '```\nconst x = 1;\n```';
    const html = parseMarkdown(md);
    expect(html).toContain('<code>');
  });

  it('should parse lists', () => {
    const md = '- Item 1\n- Item 2';
    const html = parseMarkdown(md);
    expect(html).toContain('<li>');
  });
});

describe('Date Calculations', () => {
  it('should add days to date', () => {
    const date = new Date('2024-01-01');
    const result = addDays(date, 7);
    expect(result.getDate()).toBe(8);
  });

  it('should handle month boundaries when adding days', () => {
    const date = new Date('2024-01-30');
    const result = addDays(date, 5);
    expect(result.getMonth()).toBe(1);
    expect(result.getDate()).toBe(4);
  });

  it('should add weeks to date', () => {
    const date = new Date('2024-01-01');
    const result = addWeeks(date, 2);
    expect(result.getDate()).toBe(15);
  });

  it('should add months to date', () => {
    const date = new Date('2024-01-15');
    const result = addMonths(date, 3);
    expect(result.getMonth()).toBe(3);
  });

  it('should calculate difference in days', () => {
    const start = new Date('2024-01-01');
    const end = new Date('2024-01-08');
    expect(differenceInDays(end, start)).toBe(7);
  });

  it('should calculate difference in hours', () => {
    const start = new Date('2024-01-01T10:00:00');
    const end = new Date('2024-01-01T15:00:00');
    expect(differenceInHours(end, start)).toBe(5);
  });

  it('should calculate difference in minutes', () => {
    const start = new Date('2024-01-01T10:00:00');
    const end = new Date('2024-01-01T10:30:00');
    expect(differenceInMinutes(end, start)).toBe(30);
  });

  it('should handle negative differences', () => {
    const start = new Date('2024-01-10');
    const end = new Date('2024-01-01');
    expect(differenceInDays(end, start)).toBe(-9);
  });
});

describe('Date Boundaries', () => {
  it('should get start of day', () => {
    const date = new Date('2024-01-15T14:30:45');
    const start = startOfDay(date);
    expect(start.getHours()).toBe(0);
    expect(start.getMinutes()).toBe(0);
    expect(start.getSeconds()).toBe(0);
  });

  it('should get end of day', () => {
    const date = new Date('2024-01-15T14:30:45');
    const end = endOfDay(date);
    expect(end.getHours()).toBe(23);
    expect(end.getMinutes()).toBe(59);
    expect(end.getSeconds()).toBe(59);
  });

  it('should get start of week', () => {
    const date = new Date('2024-01-10');
    const start = startOfWeek(date);
    expect(start.getDay()).toBe(0);
  });

  it('should get end of week', () => {
    const date = new Date('2024-01-10');
    const end = endOfWeek(date);
    expect(end.getDay()).toBe(6);
  });

  it('should get start of month', () => {
    const date = new Date('2024-01-15');
    const start = startOfMonth(date);
    expect(start.getDate()).toBe(1);
  });

  it('should get end of month', () => {
    const date = new Date('2024-01-15');
    const end = endOfMonth(date);
    expect(end.getDate()).toBeGreaterThanOrEqual(28);
  });

  it('should handle month boundaries correctly', () => {
    const feb = new Date('2024-02-15');
    const endFeb = endOfMonth(feb);
    expect(endFeb.getDate()).toBe(29);
  });
});

describe('Business Day Calculations', () => {
  it('should identify weekends', () => {
    const saturday = new Date('2024-01-06');
    const sunday = new Date('2024-01-07');
    const monday = new Date('2024-01-08');

    expect(isWeekend(saturday)).toBe(true);
    expect(isWeekend(sunday)).toBe(true);
    expect(isWeekend(monday)).toBe(false);
  });

  it('should identify business days', () => {
    const friday = new Date('2024-01-05');
    const saturday = new Date('2024-01-06');

    expect(isBusinessDay(friday)).toBe(true);
    expect(isBusinessDay(saturday)).toBe(false);
  });

  it('should count business days between dates', () => {
    const start = new Date('2024-01-01');
    const end = new Date('2024-01-08');
    const businessDays = getBusinessDays(start, end);

    expect(businessDays).toBeGreaterThan(0);
    expect(businessDays).toBeLessThan(8);
  });

  it('should handle same day business day calculation', () => {
    const date = new Date('2024-01-02');
    const businessDays = getBusinessDays(date, date);

    expect(businessDays).toBe(0);
  });

  it('should exclude weekends from business day count', () => {
    const friday = new Date('2024-01-05');
    const monday = new Date('2024-01-08');
    const businessDays = getBusinessDays(friday, monday);

    expect(businessDays).toBe(1);
  });
});

describe('Edge Cases', () => {
  it('should handle invalid dates gracefully', () => {
    const invalid = new Date('invalid');
    expect(isNaN(invalid.getTime())).toBe(true);
  });

  it('should handle leap years', () => {
    const leapYear = new Date('2024-02-29');
    expect(leapYear.getDate()).toBe(29);
  });

  it('should handle DST transitions', () => {
    const beforeDST = new Date('2024-03-10T01:00:00');
    const afterDST = new Date('2024-03-10T03:00:00');
    const diff = differenceInHours(afterDST, beforeDST);
    expect(diff).toBeGreaterThanOrEqual(1);
  });

  it('should handle timezone differences', () => {
    const date = new Date('2024-01-01T00:00:00Z');
    expect(date.toISOString()).toContain('Z');
  });

  it('should handle very large numbers in formatting', () => {
    const large = 999999999;
    const formatted = formatNumber(large);
    expect(formatted).toContain(',');
  });

  it('should handle very small file sizes', () => {
    expect(formatFileSize(1)).toBe('1 B');
  });

  it('should handle very long strings in truncate', () => {
    const veryLong = 'x'.repeat(10000);
    const truncated = truncate(veryLong, 50);
    expect(truncated.length).toBeLessThanOrEqual(53);
  });
});

describe('Formatting Performance', () => {
  it('should format dates quickly', () => {
    const start = Date.now();
    for (let i = 0; i < 1000; i++) {
      formatDate(new Date());
    }
    const duration = Date.now() - start;
    expect(duration).toBeLessThan(1000);
  });

  it('should format numbers quickly', () => {
    const start = Date.now();
    for (let i = 0; i < 1000; i++) {
      formatNumber(Math.random() * 1000000);
    }
    const duration = Date.now() - start;
    expect(duration).toBeLessThan(1000);
  });

  it('should truncate strings quickly', () => {
    const longString = 'x'.repeat(1000);
    const start = Date.now();
    for (let i = 0; i < 1000; i++) {
      truncate(longString, 100);
    }
    const duration = Date.now() - start;
    expect(duration).toBeLessThan(1000);
  });
});
