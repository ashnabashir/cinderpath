import { describe, it, expect, beforeEach } from 'vitest';
import { RateLimiter } from '../rate-limit';

describe('RateLimiter', () => {
  let limiter: RateLimiter;

  beforeEach(() => {
    limiter = new RateLimiter(5, 1000);
  });

  describe('check', () => {
    it('should allow requests within limit', () => {
      for (let i = 0; i < 5; i++) {
        const result = limiter.check('user1');
        expect(result.allowed).toBe(true);
        expect(result.remaining).toBe(4 - i);
      }
    });

    it('should block requests exceeding limit', () => {
      for (let i = 0; i < 5; i++) {
        limiter.check('user1');
      }

      const result = limiter.check('user1');
      expect(result.allowed).toBe(false);
      expect(result.remaining).toBe(0);
    });

    it('should track different keys separately', () => {
      for (let i = 0; i < 5; i++) {
        limiter.check('user1');
      }

      const result1 = limiter.check('user1');
      expect(result1.allowed).toBe(false);

      const result2 = limiter.check('user2');
      expect(result2.allowed).toBe(true);
      expect(result2.remaining).toBe(4);
    });

    it('should reset after window expires', async () => {
      for (let i = 0; i < 5; i++) {
        limiter.check('user1');
      }

      expect(limiter.check('user1').allowed).toBe(false);

      await new Promise((resolve) => setTimeout(resolve, 1100));

      const result = limiter.check('user1');
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(4);
    });

    it('should include resetAt timestamp', () => {
      const result = limiter.check('user1');
      expect(result.resetAt).toBeGreaterThan(Date.now());
      expect(result.resetAt).toBeLessThanOrEqual(Date.now() + 1000);
    });
  });

  describe('reset', () => {
    it('should reset specific key', () => {
      for (let i = 0; i < 5; i++) {
        limiter.check('user1');
      }

      expect(limiter.check('user1').allowed).toBe(false);

      limiter.reset('user1');

      const result = limiter.check('user1');
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(4);
    });

    it('should not affect other keys', () => {
      limiter.check('user1');
      limiter.check('user2');

      limiter.reset('user1');

      const result1 = limiter.check('user1');
      expect(result1.remaining).toBe(4);

      const result2 = limiter.check('user2');
      expect(result2.remaining).toBe(3);
    });
  });

  describe('clear', () => {
    it('should clear all limits', () => {
      limiter.check('user1');
      limiter.check('user2');
      limiter.check('user3');

      limiter.clear();

      expect(limiter.check('user1').remaining).toBe(4);
      expect(limiter.check('user2').remaining).toBe(4);
      expect(limiter.check('user3').remaining).toBe(4);
    });
  });

  describe('custom configuration', () => {
    it('should respect custom max requests', () => {
      const customLimiter = new RateLimiter(3, 1000);

      for (let i = 0; i < 3; i++) {
        expect(customLimiter.check('user1').allowed).toBe(true);
      }

      expect(customLimiter.check('user1').allowed).toBe(false);
    });

    it('should respect custom window', async () => {
      const customLimiter = new RateLimiter(2, 500);

      customLimiter.check('user1');
      customLimiter.check('user1');

      expect(customLimiter.check('user1').allowed).toBe(false);

      await new Promise((resolve) => setTimeout(resolve, 600));

      expect(customLimiter.check('user1').allowed).toBe(true);
    });
  });
});
