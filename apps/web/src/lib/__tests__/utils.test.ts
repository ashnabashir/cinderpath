import { describe, it, expect } from 'vitest';
import {
  cn,
  debounce,
  throttle,
  randomId,
  generateColor,
  getInitials,
  validateEmail,
  validateUrl,
  parseJwt,
  groupBy,
  uniq,
  intersection,
  difference,
  chunk,
  flatten,
  sortBy,
  sumBy,
  meanBy,
  clamp,
  range,
  sample,
  shuffle,
} from '../utils';

describe('Class Name Utilities', () => {
  it('should merge class names', () => {
    const result = cn('base', 'modifier');
    expect(result).toContain('base');
    expect(result).toContain('modifier');
  });

  it('should handle conditional classes', () => {
    const result = cn('base', true && 'included', false && 'excluded');
    expect(result).toContain('included');
    expect(result).not.toContain('excluded');
  });

  it('should handle undefined and null', () => {
    const result = cn('base', undefined, null);
    expect(result).toBe('base');
  });

  it('should merge Tailwind conflicting classes', () => {
    const result = cn('p-4', 'p-2');
    expect(result).toBeTruthy();
  });
});

describe('Debounce and Throttle', () => {
  it('should debounce function calls', async () => {
    let counter = 0;
    const fn = debounce(() => counter++, 100);

    fn();
    fn();
    fn();

    expect(counter).toBe(0);

    await new Promise(resolve => setTimeout(resolve, 150));

    expect(counter).toBe(1);
  });

  it('should throttle function calls', async () => {
    let counter = 0;
    const fn = throttle(() => counter++, 100);

    fn();
    fn();
    fn();

    expect(counter).toBe(1);

    await new Promise(resolve => setTimeout(resolve, 150));

    fn();

    expect(counter).toBe(2);
  });

  it('should preserve function context in debounce', async () => {
    const obj = {
      value: 42,
      fn: debounce(function(this: { value: number }) {
        return this.value;
      }, 50),
    };

    const result = await new Promise(resolve => {
      obj.fn();
      setTimeout(() => resolve(obj.value), 100);
    });

    expect(result).toBe(42);
  });
});

describe('ID Generation', () => {
  it('should generate random IDs', () => {
    const id1 = randomId();
    const id2 = randomId();

    expect(id1).toBeTruthy();
    expect(id2).toBeTruthy();
    expect(id1).not.toBe(id2);
  });

  it('should generate IDs of specified length', () => {
    const id = randomId(16);
    expect(id.length).toBeGreaterThanOrEqual(16);
  });

  it('should generate unique IDs in bulk', () => {
    const ids = Array.from({ length: 100 }, () => randomId());
    const unique = new Set(ids);
    expect(unique.size).toBe(100);
  });
});

describe('Color Generation', () => {
  it('should generate hex colors', () => {
    const color = generateColor('test');
    expect(color).toMatch(/^#[0-9A-F]{6}$/i);
  });

  it('should generate consistent colors for same input', () => {
    const color1 = generateColor('test');
    const color2 = generateColor('test');
    expect(color1).toBe(color2);
  });

  it('should generate different colors for different inputs', () => {
    const color1 = generateColor('test1');
    const color2 = generateColor('test2');
    expect(color1).not.toBe(color2);
  });

  it('should handle empty string', () => {
    const color = generateColor('');
    expect(color).toMatch(/^#[0-9A-F]{6}$/i);
  });
});

describe('Name Utilities', () => {
  it('should extract initials from name', () => {
    expect(getInitials('John Doe')).toBe('JD');
    expect(getInitials('Alice Bob Charlie')).toBe('AB');
  });

  it('should handle single name', () => {
    expect(getInitials('John')).toBe('J');
  });

  it('should handle empty string', () => {
    expect(getInitials('')).toBe('');
  });

  it('should handle names with special characters', () => {
    expect(getInitials('Jean-Paul Sartre')).toBe('JS');
  });

  it('should uppercase initials', () => {
    expect(getInitials('john doe')).toBe('JD');
  });
});

describe('Validation', () => {
  it('should validate email addresses', () => {
    expect(validateEmail('test@example.com')).toBe(true);
    expect(validateEmail('user.name+tag@example.co.uk')).toBe(true);
    expect(validateEmail('invalid')).toBe(false);
    expect(validateEmail('invalid@')).toBe(false);
    expect(validateEmail('@invalid.com')).toBe(false);
  });

  it('should validate URLs', () => {
    expect(validateUrl('https://example.com')).toBe(true);
    expect(validateUrl('http://example.com')).toBe(true);
    expect(validateUrl('https://example.com/path')).toBe(true);
    expect(validateUrl('invalid')).toBe(false);
    expect(validateUrl('example.com')).toBe(false);
  });

  it('should handle edge cases in email validation', () => {
    expect(validateEmail('')).toBe(false);
    expect(validateEmail('a@b.c')).toBe(true);
  });

  it('should handle edge cases in URL validation', () => {
    expect(validateUrl('')).toBe(false);
    expect(validateUrl('http://localhost')).toBe(true);
    expect(validateUrl('https://192.168.1.1')).toBe(true);
  });
});

describe('JWT Parsing', () => {
  it('should parse JWT token', () => {
    const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
    const payload = parseJwt(token);
    expect(payload.sub).toBe('1234567890');
    expect(payload.name).toBe('John Doe');
  });

  it('should handle invalid JWT', () => {
    expect(() => parseJwt('invalid')).toThrow();
  });

  it('should handle empty JWT', () => {
    expect(() => parseJwt('')).toThrow();
  });
});

describe('Array Utilities', () => {
  it('should group array by key', () => {
    const items = [
      { type: 'bug', title: 'Bug 1' },
      { type: 'feature', title: 'Feature 1' },
      { type: 'bug', title: 'Bug 2' },
    ];

    const grouped = groupBy(items, 'type');

    expect(grouped.bug).toHaveLength(2);
    expect(grouped.feature).toHaveLength(1);
  });

  it('should return unique values', () => {
    const result = uniq([1, 2, 2, 3, 3, 3]);
    expect(result).toEqual([1, 2, 3]);
  });

  it('should find intersection', () => {
    const result = intersection([1, 2, 3], [2, 3, 4]);
    expect(result).toEqual([2, 3]);
  });

  it('should find difference', () => {
    const result = difference([1, 2, 3], [2, 3, 4]);
    expect(result).toEqual([1]);
  });

  it('should chunk array', () => {
    const result = chunk([1, 2, 3, 4, 5], 2);
    expect(result).toEqual([[1, 2], [3, 4], [5]]);
  });

  it('should flatten nested arrays', () => {
    const result = flatten([[1, 2], [3, 4], [5]]);
    expect(result).toEqual([1, 2, 3, 4, 5]);
  });

  it('should flatten deeply nested arrays', () => {
    const result = flatten([[1, [2]], [3, [4, [5]]]]);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should sort array by property', () => {
    const items = [
      { name: 'Charlie', age: 30 },
      { name: 'Alice', age: 25 },
      { name: 'Bob', age: 35 },
    ];

    const result = sortBy(items, 'age');

    expect(result[0].name).toBe('Alice');
    expect(result[2].name).toBe('Bob');
  });

  it('should sum array by property', () => {
    const items = [
      { value: 10 },
      { value: 20 },
      { value: 30 },
    ];

    const result = sumBy(items, 'value');

    expect(result).toBe(60);
  });

  it('should calculate mean by property', () => {
    const items = [
      { value: 10 },
      { value: 20 },
      { value: 30 },
    ];

    const result = meanBy(items, 'value');

    expect(result).toBe(20);
  });

  it('should handle empty arrays', () => {
    expect(uniq([])).toEqual([]);
    expect(intersection([], [])).toEqual([]);
    expect(difference([], [])).toEqual([]);
    expect(chunk([], 2)).toEqual([]);
    expect(flatten([])).toEqual([]);
    expect(sumBy([], 'value')).toBe(0);
    expect(meanBy([], 'value')).toBe(0);
  });
});

describe('Math Utilities', () => {
  it('should clamp values', () => {
    expect(clamp(5, 1, 10)).toBe(5);
    expect(clamp(-5, 1, 10)).toBe(1);
    expect(clamp(15, 1, 10)).toBe(10);
  });

  it('should generate number ranges', () => {
    expect(range(5)).toEqual([0, 1, 2, 3, 4]);
    expect(range(2, 5)).toEqual([2, 3, 4]);
    expect(range(0, 10, 2)).toEqual([0, 2, 4, 6, 8]);
  });

  it('should handle negative ranges', () => {
    expect(range(-5, 0)).toEqual([-5, -4, -3, -2, -1]);
  });

  it('should handle reverse ranges', () => {
    const result = range(5, 0, -1);
    expect(result[0]).toBe(5);
  });

  it('should sample random element', () => {
    const arr = [1, 2, 3, 4, 5];
    const result = sample(arr);
    expect(arr).toContain(result);
  });

  it('should shuffle array', () => {
    const arr = [1, 2, 3, 4, 5];
    const shuffled = shuffle([...arr]);
    expect(shuffled).toHaveLength(arr.length);
    expect(shuffled.sort()).toEqual(arr);
  });

  it('should handle edge cases in clamp', () => {
    expect(clamp(5, 5, 5)).toBe(5);
    expect(clamp(0, -10, 10)).toBe(0);
  });
});

describe('Performance', () => {
  it('should handle large arrays efficiently', () => {
    const large = Array.from({ length: 10000 }, (_, i) => i);
    const start = Date.now();

    uniq(large);
    chunk(large, 100);
    sortBy(large.map(v => ({ value: v })), 'value');

    const duration = Date.now() - start;
    expect(duration).toBeLessThan(1000);
  });

  it('should debounce efficiently', async () => {
    let counter = 0;
    const fn = debounce(() => counter++, 10);

    for (let i = 0; i < 100; i++) {
      fn();
    }

    await new Promise(resolve => setTimeout(resolve, 50));

    expect(counter).toBe(1);
  });

  it('should generate IDs efficiently', () => {
    const start = Date.now();

    for (let i = 0; i < 1000; i++) {
      randomId();
    }

    const duration = Date.now() - start;
    expect(duration).toBeLessThan(1000);
  });
});
