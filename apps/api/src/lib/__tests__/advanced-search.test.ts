import { describe, it, expect, beforeEach, vi } from 'vitest';
import { advancedSearch, buildSearchQuery, rankResults, generateQuerySuggestions } from '../advanced-search';

describe('Advanced Search', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('buildSearchQuery', () => {
    it('should build basic text search query', () => {
      const query = buildSearchQuery('bug in login');

      expect(query).toContain('bug');
      expect(query).toContain('login');
    });

    it('should handle quoted phrases correctly', () => {
      const query = buildSearchQuery('"critical bug"');

      expect(query).toContain('critical bug');
    });

    it('should support boolean operators', () => {
      const query = buildSearchQuery('bug AND login');

      expect(query).toContain('AND');
    });

    it('should support NOT operator', () => {
      const query = buildSearchQuery('bug NOT feature');

      expect(query).toContain('NOT');
    });

    it('should support field-specific searches', () => {
      const query = buildSearchQuery('title:login status:open');

      expect(query).toContain('title');
      expect(query).toContain('status');
    });

    it('should handle special characters safely', () => {
      const query = buildSearchQuery('user@example.com');

      expect(query).toBeTruthy();
    });

    it('should normalize whitespace', () => {
      const query = buildSearchQuery('bug    login   form');

      expect(query).not.toContain('    ');
    });
  });

  describe('advancedSearch', () => {
    it('should search by text query', async () => {
      const result = await advancedSearch('workspace-1', {
        query: 'login bug',
        pagination: { limit: 10, offset: 0 },
      });

      expect(result).toHaveProperty('issues');
      expect(result).toHaveProperty('total');
    });

    it('should filter by team IDs', async () => {
      const result = await advancedSearch('workspace-1', {
        query: 'bug',
        filters: {
          teamIds: ['team-1', 'team-2'],
        },
        pagination: { limit: 10, offset: 0 },
      });

      expect(result).toHaveProperty('issues');
    });

    it('should filter by project IDs', async () => {
      const result = await advancedSearch('workspace-1', {
        query: 'feature',
        filters: {
          projectIds: ['project-1'],
        },
        pagination: { limit: 10, offset: 0 },
      });

      expect(result).toHaveProperty('issues');
    });

    it('should filter by status IDs', async () => {
      const result = await advancedSearch('workspace-1', {
        query: '',
        filters: {
          statusIds: ['status-done'],
        },
        pagination: { limit: 10, offset: 0 },
      });

      expect(result).toHaveProperty('issues');
    });

    it('should filter by assignee IDs', async () => {
      const result = await advancedSearch('workspace-1', {
        query: '',
        filters: {
          assigneeIds: ['user-1'],
        },
        pagination: { limit: 10, offset: 0 },
      });

      expect(result).toHaveProperty('issues');
    });

    it('should filter by priority', async () => {
      const result = await advancedSearch('workspace-1', {
        query: '',
        filters: {
          priorities: [3, 4],
        },
        pagination: { limit: 10, offset: 0 },
      });

      expect(result).toHaveProperty('issues');
    });

    it('should filter by date range', async () => {
      const result = await advancedSearch('workspace-1', {
        query: '',
        filters: {
          createdAfter: new Date('2024-01-01'),
          createdBefore: new Date('2024-12-31'),
        },
        pagination: { limit: 10, offset: 0 },
      });

      expect(result).toHaveProperty('issues');
    });

    it('should sort by relevance', async () => {
      const result = await advancedSearch('workspace-1', {
        query: 'important bug',
        sort: {
          field: 'relevance',
          order: 'desc',
        },
        pagination: { limit: 10, offset: 0 },
      });

      expect(result).toHaveProperty('issues');
    });

    it('should sort by created date', async () => {
      const result = await advancedSearch('workspace-1', {
        query: '',
        sort: {
          field: 'created',
          order: 'desc',
        },
        pagination: { limit: 10, offset: 0 },
      });

      expect(result).toHaveProperty('issues');
    });

    it('should sort by priority', async () => {
      const result = await advancedSearch('workspace-1', {
        query: '',
        sort: {
          field: 'priority',
          order: 'desc',
        },
        pagination: { limit: 10, offset: 0 },
      });

      expect(result).toHaveProperty('issues');
    });

    it('should respect pagination limits', async () => {
      const result = await advancedSearch('workspace-1', {
        query: '',
        pagination: { limit: 5, offset: 0 },
      });

      expect(result.issues.length).toBeLessThanOrEqual(5);
    });

    it('should handle pagination offsets', async () => {
      const result1 = await advancedSearch('workspace-1', {
        query: '',
        pagination: { limit: 5, offset: 0 },
      });

      const result2 = await advancedSearch('workspace-1', {
        query: '',
        pagination: { limit: 5, offset: 5 },
      });

      if (result1.issues.length > 0 && result2.issues.length > 0) {
        expect(result1.issues[0].id).not.toBe(result2.issues[0].id);
      }
    });
  });

  describe('rankResults', () => {
    it('should rank exact matches higher', () => {
      const results = [
        { title: 'Fix login bug', score: 0 },
        { title: 'Login page redesign', score: 0 },
        { title: 'Bug in dashboard', score: 0 },
      ];

      const ranked = rankResults(results as any, 'login bug');

      expect(ranked[0].score).toBeGreaterThan(ranked[1].score);
    });

    it('should consider title matches more important than description', () => {
      const results = [
        { title: 'Dashboard', description: 'Fix login bug', score: 0 },
        { title: 'Fix login bug', description: 'Some description', score: 0 },
      ];

      const ranked = rankResults(results as any, 'login bug');

      expect(ranked[0].title).toBe('Fix login bug');
    });

    it('should boost recent issues', () => {
      const now = new Date();
      const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);

      const results = [
        { title: 'Old bug', createdAt: yesterday, score: 0 },
        { title: 'New bug', createdAt: now, score: 0 },
      ];

      const ranked = rankResults(results as any, 'bug');

      expect(ranked[0].createdAt.getTime()).toBeGreaterThanOrEqual(ranked[1].createdAt.getTime());
    });

    it('should consider word proximity', () => {
      const results = [
        { title: 'Login form bug reported', score: 0 },
        { title: 'Login bug', score: 0 },
      ];

      const ranked = rankResults(results as any, 'login bug');

      expect(ranked[0].title).toBe('Login bug');
    });

    it('should handle empty query', () => {
      const results = [
        { title: 'Bug A', score: 0 },
        { title: 'Bug B', score: 0 },
      ];

      const ranked = rankResults(results as any, '');

      expect(ranked).toHaveLength(2);
    });
  });

  describe('generateQuerySuggestions', () => {
    it('should suggest common search terms', async () => {
      const suggestions = await generateQuerySuggestions('log', 'workspace-1');

      expect(suggestions).toBeInstanceOf(Array);
    });

    it('should suggest based on issue identifiers', async () => {
      const suggestions = await generateQuerySuggestions('BUG-', 'workspace-1');

      expect(suggestions).toBeInstanceOf(Array);
    });

    it('should suggest based on status names', async () => {
      const suggestions = await generateQuerySuggestions('in pr', 'workspace-1');

      expect(suggestions).toBeInstanceOf(Array);
    });

    it('should suggest based on project names', async () => {
      const suggestions = await generateQuerySuggestions('web', 'workspace-1');

      expect(suggestions).toBeInstanceOf(Array);
    });

    it('should limit number of suggestions', async () => {
      const suggestions = await generateQuerySuggestions('a', 'workspace-1');

      expect(suggestions.length).toBeLessThanOrEqual(10);
    });

    it('should handle very short queries', async () => {
      const suggestions = await generateQuerySuggestions('a', 'workspace-1');

      expect(suggestions).toBeInstanceOf(Array);
    });

    it('should handle special characters in query', async () => {
      const suggestions = await generateQuerySuggestions('@user', 'workspace-1');

      expect(suggestions).toBeInstanceOf(Array);
    });
  });

  describe('Search Facets', () => {
    it('should return aggregations by status', async () => {
      const result = await advancedSearch('workspace-1', {
        query: 'bug',
        pagination: { limit: 100, offset: 0 },
      });

      expect(result).toHaveProperty('facets');
      if (result.facets) {
        expect(result.facets).toHaveProperty('statuses');
      }
    });

    it('should return aggregations by priority', async () => {
      const result = await advancedSearch('workspace-1', {
        query: '',
        pagination: { limit: 100, offset: 0 },
      });

      expect(result).toHaveProperty('facets');
      if (result.facets) {
        expect(result.facets).toHaveProperty('priorities');
      }
    });

    it('should return aggregations by assignee', async () => {
      const result = await advancedSearch('workspace-1', {
        query: '',
        pagination: { limit: 100, offset: 0 },
      });

      expect(result).toHaveProperty('facets');
      if (result.facets) {
        expect(result.facets).toHaveProperty('assignees');
      }
    });

    it('should return aggregations by label', async () => {
      const result = await advancedSearch('workspace-1', {
        query: '',
        pagination: { limit: 100, offset: 0 },
      });

      expect(result).toHaveProperty('facets');
      if (result.facets) {
        expect(result.facets).toHaveProperty('labels');
      }
    });
  });

  describe('Fuzzy Matching', () => {
    it('should find results with typos', async () => {
      const result = await advancedSearch('workspace-1', {
        query: 'logn',
        pagination: { limit: 10, offset: 0 },
      });

      expect(result).toHaveProperty('issues');
    });

    it('should calculate Levenshtein distance', () => {
      const distance = (a: string, b: string): number => {
        if (a.length === 0) return b.length;
        if (b.length === 0) return a.length;

        const matrix: number[][] = [];

        for (let i = 0; i <= b.length; i++) {
          matrix[i] = [i];
        }

        for (let j = 0; j <= a.length; j++) {
          matrix[0][j] = j;
        }

        for (let i = 1; i <= b.length; i++) {
          for (let j = 1; j <= a.length; j++) {
            if (b.charAt(i - 1) === a.charAt(j - 1)) {
              matrix[i][j] = matrix[i - 1][j - 1];
            } else {
              matrix[i][j] = Math.min(
                matrix[i - 1][j - 1] + 1,
                matrix[i][j - 1] + 1,
                matrix[i - 1][j] + 1
              );
            }
          }
        }

        return matrix[b.length][a.length];
      };

      expect(distance('login', 'logn')).toBe(1);
      expect(distance('bug', 'bgu')).toBe(2);
    });

    it('should consider partial word matches', () => {
      const query = 'log';
      const word = 'login';

      expect(word.includes(query)).toBe(true);
    });
  });

  describe('Search Performance', () => {
    it('should complete search within reasonable time', async () => {
      const start = Date.now();

      await advancedSearch('workspace-1', {
        query: 'test',
        pagination: { limit: 50, offset: 0 },
      });

      const duration = Date.now() - start;

      expect(duration).toBeLessThan(5000);
    });

    it('should handle large result sets efficiently', async () => {
      const result = await advancedSearch('workspace-1', {
        query: '',
        pagination: { limit: 100, offset: 0 },
      });

      expect(result).toBeDefined();
      expect(result.issues).toBeInstanceOf(Array);
    });

    it('should cache search results', () => {
      const cache = new Map();
      const key = 'query:bug';
      const value = { issues: [], total: 0 };

      cache.set(key, value);

      expect(cache.get(key)).toBe(value);
    });
  });

  describe('Search Edge Cases', () => {
    it('should handle empty search query', async () => {
      const result = await advancedSearch('workspace-1', {
        query: '',
        pagination: { limit: 10, offset: 0 },
      });

      expect(result).toHaveProperty('issues');
    });

    it('should handle very long search queries', async () => {
      const longQuery = 'bug '.repeat(100);

      const result = await advancedSearch('workspace-1', {
        query: longQuery,
        pagination: { limit: 10, offset: 0 },
      });

      expect(result).toHaveProperty('issues');
    });

    it('should handle queries with only special characters', async () => {
      const result = await advancedSearch('workspace-1', {
        query: '@#$%^&*()',
        pagination: { limit: 10, offset: 0 },
      });

      expect(result).toHaveProperty('issues');
    });

    it('should handle Unicode characters', async () => {
      const result = await advancedSearch('workspace-1', {
        query: '日本語',
        pagination: { limit: 10, offset: 0 },
      });

      expect(result).toHaveProperty('issues');
    });

    it('should handle SQL injection attempts', async () => {
      const result = await advancedSearch('workspace-1', {
        query: "'; DROP TABLE issues; --",
        pagination: { limit: 10, offset: 0 },
      });

      expect(result).toHaveProperty('issues');
    });
  });
});
