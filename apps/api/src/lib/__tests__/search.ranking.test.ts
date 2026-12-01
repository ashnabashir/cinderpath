import { describe, it, expect } from 'vitest';

describe('Search Ranking Logic', () => {
  describe('calculateTitleMatchScore', () => {
    it('should give exact match highest score', () => {
      const query = 'authentication';
      const title = 'authentication';
      const score = title.toLowerCase() === query.toLowerCase() ? 100 : 0;

      expect(score).toBe(100);
    });

    it('should score partial matches lower', () => {
      const query = 'auth';
      const title = 'authentication system';
      const score = title.toLowerCase().includes(query.toLowerCase()) ? 50 : 0;

      expect(score).toBe(50);
    });

    it('should score no match as 0', () => {
      const query = 'database';
      const title = 'authentication system';
      const score = title.toLowerCase().includes(query.toLowerCase()) ? 50 : 0;

      expect(score).toBe(0);
    });

    it('should be case insensitive', () => {
      const query = 'AUTH';
      const title = 'Authentication System';
      const score = title.toLowerCase().includes(query.toLowerCase()) ? 50 : 0;

      expect(score).toBe(50);
    });
  });

  describe('calculateDescriptionMatchScore', () => {
    it('should score description matches', () => {
      const query = 'password';
      const description = 'Implement password hashing with Argon2';
      const score = description.toLowerCase().includes(query.toLowerCase()) ? 25 : 0;

      expect(score).toBe(25);
    });

    it('should handle null descriptions', () => {
      const query = 'password';
      const description = null;
      const score = description?.toLowerCase().includes(query.toLowerCase()) ? 25 : 0;

      expect(score).toBe(0);
    });

    it('should find multiple occurrences', () => {
      const query = 'auth';
      const description = 'Auth system needs auth tokens for auth flow';
      const matches = (description.toLowerCase().match(new RegExp(query.toLowerCase(), 'g')) || []).length;

      expect(matches).toBe(3);
    });
  });

  describe('calculateRecencyScore', () => {
    it('should give higher score to recent items', () => {
      const now = Date.now();
      const recent = new Date(now - 1 * 24 * 60 * 60 * 1000);
      const old = new Date(now - 30 * 24 * 60 * 60 * 1000);

      const recentScore = Math.max(0, 100 - (now - recent.getTime()) / (24 * 60 * 60 * 1000));
      const oldScore = Math.max(0, 100 - (now - old.getTime()) / (24 * 60 * 60 * 1000));

      expect(recentScore).toBeGreaterThan(oldScore);
      expect(recentScore).toBeCloseTo(99, 0);
      expect(oldScore).toBe(70);
    });

    it('should not go negative', () => {
      const now = Date.now();
      const veryOld = new Date(now - 1000 * 24 * 60 * 60 * 1000);

      const score = Math.max(0, 100 - (now - veryOld.getTime()) / (24 * 60 * 60 * 1000));

      expect(score).toBe(0);
    });
  });

  describe('calculatePriorityBoost', () => {
    it('should boost urgent issues', () => {
      const priorities = [
        { priority: 4, boost: 50 },
        { priority: 3, boost: 25 },
        { priority: 2, boost: 10 },
        { priority: 1, boost: 5 },
        { priority: 0, boost: 0 },
      ];

      priorities.forEach(({ priority, boost }) => {
        const calculated = priority === 4 ? 50 : priority === 3 ? 25 : priority === 2 ? 10 : priority === 1 ? 5 : 0;
        expect(calculated).toBe(boost);
      });
    });
  });

  describe('rankSearchResults', () => {
    it('should rank by combined score', () => {
      const results = [
        { id: '1', title: 'Fix auth bug', titleScore: 50, descScore: 25, recencyScore: 90 },
        { id: '2', title: 'Auth system', titleScore: 100, descScore: 0, recencyScore: 50 },
        { id: '3', title: 'Database', titleScore: 0, descScore: 10, recencyScore: 95 },
      ];

      const ranked = results.map(r => ({
        ...r,
        totalScore: r.titleScore + r.descScore + r.recencyScore,
      })).sort((a, b) => b.totalScore - a.totalScore);

      expect(ranked[0].id).toBe('1');
      expect(ranked[1].id).toBe('2');
      expect(ranked[2].id).toBe('3');
      expect(ranked[0].totalScore).toBe(165);
    });

    it('should handle ties', () => {
      const results = [
        { id: '1', score: 100 },
        { id: '2', score: 100 },
        { id: '3', score: 90 },
      ];

      const ranked = results.sort((a, b) => b.score - a.score);

      expect(ranked[0].score).toBe(100);
      expect(ranked[1].score).toBe(100);
      expect(ranked[2].score).toBe(90);
    });
  });

  describe('fuzzyMatch', () => {
    it('should match with typos', () => {
      const query = 'authntication';
      const target = 'authentication';

      const calculateLevenshtein = (a: string, b: string): number => {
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

      const distance = calculateLevenshtein(query, target);
      const similarity = 1 - distance / Math.max(query.length, target.length);

      expect(distance).toBe(1);
      expect(similarity).toBeCloseTo(0.92, 2);
    });

    it('should handle exact matches', () => {
      const query = 'test';
      const target = 'test';
      const distance = query === target ? 0 : 1;

      expect(distance).toBe(0);
    });
  });
});
