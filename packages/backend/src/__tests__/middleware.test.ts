import { FastifyInstance } from 'fastify';
import Fastify from 'fastify';
import { authenticateJWT, authenticateJWTOptional } from '../auth/middleware';
import { generateToken } from '../auth/jwt';

describe('Auth Middleware', () => {
  let app: FastifyInstance;
  const testUserId = 'test-user-456';
  const testEmail = 'middleware@example.com';
  let validToken: string;

  beforeEach(async () => {
    app = Fastify();
    validToken = generateToken(testUserId, testEmail);
  });

  afterEach(async () => {
    await app.close();
  });

  describe('authenticateJWT', () => {
    beforeEach(() => {
      app.get('/protected', { preHandler: authenticateJWT }, async (request) => {
        return {
          success: true,
          userId: request.user?.userId,
          email: request.user?.email,
        };
      });
    });

    test('allows request with valid Bearer token', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/protected',
        headers: {
          authorization: `Bearer ${validToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.userId).toBe(testUserId);
      expect(body.email).toBe(testEmail);
    });

    test('attaches user to request object', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/protected',
        headers: {
          authorization: `Bearer ${validToken}`,
        },
      });

      const body = JSON.parse(response.body);
      expect(body.userId).toBe(testUserId);
      expect(body.email).toBe(testEmail);
    });

    test('rejects request without Authorization header', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/protected',
      });

      expect(response.statusCode).toBe(401);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Unauthorized');
      expect(body.message).toContain('Missing or invalid Authorization header');
    });

    test('rejects request with empty Authorization header', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/protected',
        headers: {
          authorization: '',
        },
      });

      expect(response.statusCode).toBe(401);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Unauthorized');
    });

    test('rejects request with malformed Authorization header', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/protected',
        headers: {
          authorization: 'NotBearer token123',
        },
      });

      expect(response.statusCode).toBe(401);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Unauthorized');
    });

    test('rejects request with invalid token signature', async () => {
      const invalidToken = validToken.slice(0, -1) + 'X';

      const response = await app.inject({
        method: 'GET',
        url: '/protected',
        headers: {
          authorization: `Bearer ${invalidToken}`,
        },
      });

      expect(response.statusCode).toBe(401);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Unauthorized');
      expect(body.message).toContain('Invalid or malformed token');
    });

    test('rejects request with expired token', async () => {
      const jwt = require('jsonwebtoken');
      const config = require('../config').default;

      const expiredToken = jwt.sign(
        { userId: testUserId },
        config.JWT_SECRET,
        { expiresIn: '-1s' }
      );

      const response = await app.inject({
        method: 'GET',
        url: '/protected',
        headers: {
          authorization: `Bearer ${expiredToken}`,
        },
      });

      expect(response.statusCode).toBe(401);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Unauthorized');
      expect(body.message).toContain('expired');
    });

    test('rejects request with completely malformed token', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/protected',
        headers: {
          authorization: 'Bearer not-a-valid-jwt',
        },
      });

      expect(response.statusCode).toBe(401);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Unauthorized');
    });

    test('works with case-sensitive Bearer keyword', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/protected',
        headers: {
          authorization: `bearer ${validToken}`, // lowercase
        },
      });

      expect(response.statusCode).toBe(401);
    });
  });

  describe('authenticateJWTOptional', () => {
    beforeEach(() => {
      app.get('/optional', { preHandler: authenticateJWTOptional }, async (request) => {
        return {
          success: true,
          authenticated: !!request.user,
          userId: request.user?.userId,
        };
      });
    });

    test('allows request with valid token and attaches user', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/optional',
        headers: {
          authorization: `Bearer ${validToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.authenticated).toBe(true);
      expect(body.userId).toBe(testUserId);
    });

    test('allows request without Authorization header', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/optional',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.authenticated).toBe(false);
      expect(body.userId).toBeUndefined();
    });

    test('allows request with invalid token but does not attach user', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/optional',
        headers: {
          authorization: 'Bearer invalid-token',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.authenticated).toBe(false);
      expect(body.userId).toBeUndefined();
    });

    test('allows request with expired token but does not attach user', async () => {
      const jwt = require('jsonwebtoken');
      const config = require('../config').default;

      const expiredToken = jwt.sign(
        { userId: testUserId },
        config.JWT_SECRET,
        { expiresIn: '-1s' }
      );

      const response = await app.inject({
        method: 'GET',
        url: '/optional',
        headers: {
          authorization: `Bearer ${expiredToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.authenticated).toBe(false);
    });

    test('allows request with malformed Authorization header', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/optional',
        headers: {
          authorization: 'NotBearer something',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.authenticated).toBe(false);
    });

    test('sets user to undefined on authentication failure', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/optional',
        headers: {
          authorization: 'Bearer bad-token',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.userId).toBeUndefined();
    });
  });

  describe('Middleware Comparison', () => {
    test('authenticateJWT rejects while authenticateJWTOptional allows same invalid request', async () => {
      app.get('/strict', { preHandler: authenticateJWT }, async () => ({ result: 'strict' }));
      app.get('/optional', { preHandler: authenticateJWTOptional }, async () => ({ result: 'optional' }));

      const strictResponse = await app.inject({
        method: 'GET',
        url: '/strict',
      });

      const optionalResponse = await app.inject({
        method: 'GET',
        url: '/optional',
      });

      expect(strictResponse.statusCode).toBe(401);
      expect(optionalResponse.statusCode).toBe(200);
    });
  });
});
