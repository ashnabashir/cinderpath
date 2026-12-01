import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import Fastify, { type FastifyInstance } from 'fastify';
import { authRoutes } from '../routes/auth.js';
import cookie from '@fastify/cookie';
import session from '@fastify/session';

describe('Auth API Integration', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = Fastify();
    await app.register(cookie);
    await app.register(session, {
      secret: 'test-secret',
      cookie: { secure: false },
      saveUninitialized: false,
    });
    await app.register(authRoutes);
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /auth/register', () => {
    it('should register new user with valid data', async () => {
      const timestamp = Date.now();
      const response = await app.inject({
        method: 'POST',
        url: '/auth/register',
        payload: {
          email: `test${timestamp}@example.com`,
          password: 'password123',
          name: 'Test User',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.user).toBeDefined();
      expect(body.user.email).toBe(`test${timestamp}@example.com`);
      expect(body.user.name).toBe('Test User');
      expect(body.user.id).toBeDefined();
      expect(body.user.avatar).toBeNull();
      
      const cookie = response.headers['set-cookie'];
      expect(cookie).toBeDefined();
      expect(cookie).toContain('sessionId');
    });

    it('should reject registration with existing email', async () => {
      const email = 'duplicate@example.com';
      
      await app.inject({
        method: 'POST',
        url: '/auth/register',
        payload: {
          email,
          password: 'password123',
          name: 'First User',
        },
      });

      const response = await app.inject({
        method: 'POST',
        url: '/auth/register',
        payload: {
          email,
          password: 'password123',
          name: 'Second User',
        },
      });

      expect(response.statusCode).toBe(400);
    });

    it('should reject registration with invalid email', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/auth/register',
        payload: {
          email: 'invalid-email',
          password: 'password123',
          name: 'Test User',
        },
      });

      expect(response.statusCode).toBe(400);
    });

    it('should reject registration with short password', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/auth/register',
        payload: {
          email: 'test@example.com',
          password: 'short',
          name: 'Test User',
        },
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('POST /auth/login', () => {
    beforeAll(async () => {
      await app.inject({
        method: 'POST',
        url: '/auth/register',
        payload: {
          email: 'logintest@example.com',
          password: 'password123',
          name: 'Login Test User',
        },
      });
    });

    it('should login with correct credentials', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/auth/login',
        payload: {
          email: 'logintest@example.com',
          password: 'password123',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.user).toBeDefined();
      expect(body.user.email).toBe('logintest@example.com');
    });

    it('should reject login with incorrect password', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/auth/login',
        payload: {
          email: 'logintest@example.com',
          password: 'wrongpassword',
        },
      });

      expect(response.statusCode).toBe(401);
    });

    it('should reject login with non-existent email', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/auth/login',
        payload: {
          email: 'nonexistent@example.com',
          password: 'password123',
        },
      });

      expect(response.statusCode).toBe(401);
    });
  });

  describe('GET /auth/me', () => {
    it('should return user data when authenticated', async () => {
      const registerResponse = await app.inject({
        method: 'POST',
        url: '/auth/register',
        payload: {
          email: `metest${Date.now()}@example.com`,
          password: 'password123',
          name: 'Me Test User',
        },
      });

      const cookie = registerResponse.headers['set-cookie'];

      const response = await app.inject({
        method: 'GET',
        url: '/auth/me',
        headers: {
          cookie: cookie as string,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.user).toBeDefined();
    });

    it('should return 401 when not authenticated', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/auth/me',
      });

      expect(response.statusCode).toBe(401);
    });
  });

  describe('POST /auth/logout', () => {
    it('should logout successfully', async () => {
      const registerResponse = await app.inject({
        method: 'POST',
        url: '/auth/register',
        payload: {
          email: `logouttest${Date.now()}@example.com`,
          password: 'password123',
          name: 'Logout Test User',
        },
      });

      const cookie = registerResponse.headers['set-cookie'];

      const response = await app.inject({
        method: 'POST',
        url: '/auth/logout',
        headers: {
          cookie: cookie as string,
        },
      });

      expect(response.statusCode).toBe(200);
    });
  });
});
