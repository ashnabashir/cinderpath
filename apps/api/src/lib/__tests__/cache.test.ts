import { describe, it, expect, beforeEach, vi } from 'vitest';
import { InMemoryCache } from '../cache';

describe('InMemoryCache', () => {
  let cache: InMemoryCache;

  beforeEach(() => {
    cache = new InMemoryCache();
  });

  describe('set and get', () => {
    it('should set and retrieve value', () => {
      cache.set('key', 'value');
      expect(cache.get('key')).toBe('value');
    });

    it('should handle different data types', () => {
      cache.set('string', 'text');
      cache.set('number', 123);
      cache.set('boolean', true);
      cache.set('object', { foo: 'bar' });
      cache.set('array', [1, 2, 3]);

      expect(cache.get('string')).toBe('text');
      expect(cache.get('number')).toBe(123);
      expect(cache.get('boolean')).toBe(true);
      expect(cache.get('object')).toEqual({ foo: 'bar' });
      expect(cache.get('array')).toEqual([1, 2, 3]);
    });

    it('should return null for non-existent key', () => {
      expect(cache.get('non-existent')).toBeNull();
    });
  });

  describe('expiration', () => {
    it('should expire after TTL', async () => {
      cache.set('key', 'value', 0.1);
      expect(cache.get('key')).toBe('value');

      await new Promise((resolve) => setTimeout(resolve, 150));
      expect(cache.get('key')).toBeNull();
    });

    it('should not expire before TTL', async () => {
      cache.set('key', 'value', 1);
      await new Promise((resolve) => setTimeout(resolve, 100));
      expect(cache.get('key')).toBe('value');
    });
  });

  describe('delete', () => {
    it('should delete existing key', () => {
      cache.set('key', 'value');
      expect(cache.has('key')).toBe(true);

      cache.delete('key');
      expect(cache.has('key')).toBe(false);
      expect(cache.get('key')).toBeNull();
    });

    it('should handle deleting non-existent key', () => {
      expect(() => cache.delete('non-existent')).not.toThrow();
    });
  });

  describe('clear', () => {
    it('should clear all entries', () => {
      cache.set('key1', 'value1');
      cache.set('key2', 'value2');
      cache.set('key3', 'value3');

      expect(cache.size()).toBe(3);

      cache.clear();
      expect(cache.size()).toBe(0);
      expect(cache.get('key1')).toBeNull();
      expect(cache.get('key2')).toBeNull();
      expect(cache.get('key3')).toBeNull();
    });
  });

  describe('has', () => {
    it('should return true for existing key', () => {
      cache.set('key', 'value');
      expect(cache.has('key')).toBe(true);
    });

    it('should return false for non-existent key', () => {
      expect(cache.has('non-existent')).toBe(false);
    });

    it('should return false for expired key', async () => {
      cache.set('key', 'value', 0.1);
      expect(cache.has('key')).toBe(true);

      await new Promise((resolve) => setTimeout(resolve, 150));
      expect(cache.has('key')).toBe(false);
    });
  });

  describe('getOrSet', () => {
    it('should return cached value if exists', async () => {
      cache.set('key', 'cached-value');

      const factory = vi.fn(() => Promise.resolve('new-value'));
      const value = await cache.getOrSet('key', factory);

      expect(value).toBe('cached-value');
      expect(factory).not.toHaveBeenCalled();
    });

    it('should call factory and cache if value does not exist', async () => {
      const factory = vi.fn(() => Promise.resolve('new-value'));
      const value = await cache.getOrSet('key', factory);

      expect(value).toBe('new-value');
      expect(factory).toHaveBeenCalledOnce();
      expect(cache.get('key')).toBe('new-value');
    });

    it('should use custom TTL', async () => {
      const factory = () => Promise.resolve('value');
      await cache.getOrSet('key', factory, 0.1);

      expect(cache.get('key')).toBe('value');

      await new Promise((resolve) => setTimeout(resolve, 150));
      expect(cache.get('key')).toBeNull();
    });
  });
});
