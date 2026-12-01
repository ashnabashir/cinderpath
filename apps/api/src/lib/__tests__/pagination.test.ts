import { describe, it, expect } from 'vitest';
import {
  parsePaginationParams,
  createPaginationMeta,
  createPaginatedResponse,
} from '../pagination';

describe('pagination utilities', () => {
  describe('parsePaginationParams', () => {
    it('should use default values', () => {
      const result = parsePaginationParams({});
      expect(result).toEqual({ skip: 0, take: 20 });
    });

    it('should parse page and limit', () => {
      const result = parsePaginationParams({ page: 2, limit: 10 });
      expect(result).toEqual({ skip: 10, take: 10 });
    });

    it('should use offset if provided', () => {
      const result = parsePaginationParams({ offset: 15, limit: 10 });
      expect(result).toEqual({ skip: 15, take: 10 });
    });

    it('should enforce minimum page of 1', () => {
      const result = parsePaginationParams({ page: 0, limit: 10 });
      expect(result).toEqual({ skip: 0, take: 10 });

      const result2 = parsePaginationParams({ page: -1, limit: 10 });
      expect(result2).toEqual({ skip: 0, take: 10 });
    });

    it('should enforce maximum limit of 100', () => {
      const result = parsePaginationParams({ page: 1, limit: 200 });
      expect(result).toEqual({ skip: 0, take: 100 });
    });

    it('should enforce minimum limit of 1', () => {
      const result = parsePaginationParams({ page: 1, limit: 0 });
      expect(result).toEqual({ skip: 0, take: 1 });
    });
  });

  describe('createPaginationMeta', () => {
    it('should create meta for first page', () => {
      const meta = createPaginationMeta(100, 1, 20);
      expect(meta).toEqual({
        page: 1,
        limit: 20,
        total: 100,
        totalPages: 5,
        hasNextPage: true,
        hasPreviousPage: false,
      });
    });

    it('should create meta for middle page', () => {
      const meta = createPaginationMeta(100, 3, 20);
      expect(meta).toEqual({
        page: 3,
        limit: 20,
        total: 100,
        totalPages: 5,
        hasNextPage: true,
        hasPreviousPage: true,
      });
    });

    it('should create meta for last page', () => {
      const meta = createPaginationMeta(100, 5, 20);
      expect(meta).toEqual({
        page: 5,
        limit: 20,
        total: 100,
        totalPages: 5,
        hasNextPage: false,
        hasPreviousPage: true,
      });
    });

    it('should handle exact division', () => {
      const meta = createPaginationMeta(60, 1, 20);
      expect(meta.totalPages).toBe(3);
    });

    it('should handle partial last page', () => {
      const meta = createPaginationMeta(55, 1, 20);
      expect(meta.totalPages).toBe(3);
    });

    it('should handle empty results', () => {
      const meta = createPaginationMeta(0, 1, 20);
      expect(meta).toEqual({
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPreviousPage: false,
      });
    });
  });

  describe('createPaginatedResponse', () => {
    it('should create paginated response', () => {
      const data = [1, 2, 3, 4, 5];
      const response = createPaginatedResponse(data, 100, 1, 20);

      expect(response.data).toEqual(data);
      expect(response.meta).toEqual({
        page: 1,
        limit: 20,
        total: 100,
        totalPages: 5,
        hasNextPage: true,
        hasPreviousPage: false,
      });
    });

    it('should handle empty data', () => {
      const response = createPaginatedResponse([], 0, 1, 20);

      expect(response.data).toEqual([]);
      expect(response.meta.total).toBe(0);
      expect(response.meta.totalPages).toBe(0);
    });
  });
});
