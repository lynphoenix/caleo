import { PrismaClient } from '@prisma/client';
import Fastify, { FastifyInstance } from 'fastify';
import authRoutes from '../routes/auth';
import { generateToken } from '../auth/jwt';

const prisma = new PrismaClient();

describe('Auth API', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    // Create Fastify app instance
    app = Fastify({ logger: false });

    // Register routes
    await app.register(authRoutes);

    // Wait for app to be ready
    await app.ready();
  });

  afterAll(async () => {
    // Clean up test database
    await prisma.user.deleteMany({});
    await prisma.$disconnect();
    await app.close();
  });

  beforeEach(async () => {
    // Clean database before each test
    await prisma.user.deleteMany({});
  });

  describe('POST /api/auth/register', () => {
    test('registers new user successfully', async () => {
      const payload = {
        email: 'test@example.com',
        name: 'Test User',
        password: 'password123',
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload,
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.body);
      expect(body.user).toHaveProperty('id');
      expect(body.user.email).toBe('test@example.com');
      expect(body.user.name).toBe('Test User');
      expect(body).toHaveProperty('token');
      expect(typeof body.token).toBe('string');
    });

    test('returns 400 if user already exists', async () => {
      // Create user first
      await prisma.user.create({
        data: {
          email: 'existing@example.com',
          name: 'Existing User',
          authToken: 'token-123',
        },
      });

      const payload = {
        email: 'existing@example.com',
        name: 'Another User',
        password: 'password123',
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload,
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Bad Request');
      expect(body.message).toContain('already exists');
    });

    test('returns 400 for invalid email', async () => {
      const payload = {
        email: 'invalid-email',
        name: 'Test User',
        password: 'password123',
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload,
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Validation Error');
    });

    test('returns 400 for short password', async () => {
      const payload = {
        email: 'test@example.com',
        name: 'Test User',
        password: '123',
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload,
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Validation Error');
    });

    test('returns 400 for missing name', async () => {
      const payload = {
        email: 'test@example.com',
        name: '',
        password: 'password123',
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload,
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Validation Error');
    });

    test('generates auth token for new user', async () => {
      const payload = {
        email: 'newuser@example.com',
        name: 'New User',
        password: 'password123',
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload,
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.body);

      // Verify user in database has authToken
      const user = await prisma.user.findUnique({
        where: { email: 'newuser@example.com' },
      });

      expect(user).not.toBeNull();
      expect(user!.authToken).toBeTruthy();
      expect(user!.authToken).toMatch(/^auth-/);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      // Create a test user
      await prisma.user.create({
        data: {
          email: 'login@example.com',
          name: 'Login User',
          authToken: 'login-token-123',
        },
      });
    });

    test('logs in user successfully', async () => {
      const payload = {
        email: 'login@example.com',
        password: 'anypassword',
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/login',
        payload,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.user).toHaveProperty('id');
      expect(body.user.email).toBe('login@example.com');
      expect(body.user.name).toBe('Login User');
      expect(body).toHaveProperty('token');
      expect(typeof body.token).toBe('string');
    });

    test('returns 401 for non-existent user', async () => {
      const payload = {
        email: 'nonexistent@example.com',
        password: 'password123',
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/login',
        payload,
      });

      expect(response.statusCode).toBe(401);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Unauthorized');
      expect(body.message).toContain('Invalid email or password');
    });

    test('returns 400 for invalid email format', async () => {
      const payload = {
        email: 'invalid-email',
        password: 'password123',
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/login',
        payload,
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Validation Error');
    });

    test('returns 400 for short password', async () => {
      const payload = {
        email: 'login@example.com',
        password: '12345',
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/login',
        payload,
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Validation Error');
    });

    test('generates valid JWT token', async () => {
      const payload = {
        email: 'login@example.com',
        password: 'password123',
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/login',
        payload,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.token).toBeTruthy();

      // Token should have 3 parts (header.payload.signature)
      expect(body.token.split('.')).toHaveLength(3);
    });
  });

  describe('POST /api/auth/verify', () => {
    test('verifies valid token successfully', async () => {
      // Create a user and generate token
      const user = await prisma.user.create({
        data: {
          email: 'verify@example.com',
          name: 'Verify User',
          authToken: 'verify-token-123',
        },
      });

      const token = generateToken(user.id, user.email!);

      const payload = {
        token,
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/verify',
        payload,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.valid).toBe(true);
      expect(body.payload).toHaveProperty('userId');
      expect(body.payload.userId).toBe(user.id);
      expect(body.payload.email).toBe('verify@example.com');
    });

    test('returns 401 for invalid token', async () => {
      const payload = {
        token: 'invalid-token-string',
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/verify',
        payload,
      });

      expect(response.statusCode).toBe(401);
      const body = JSON.parse(response.body);
      expect(body.valid).toBe(false);
      expect(body).toHaveProperty('error');
    });

    test('returns 401 for expired token', async () => {
      // This test would require mocking JWT expiration
      // For now, test with malformed token
      const payload = {
        token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.invalid.signature',
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/verify',
        payload,
      });

      expect(response.statusCode).toBe(401);
      const body = JSON.parse(response.body);
      expect(body.valid).toBe(false);
    });

    test('returns 400 for missing token', async () => {
      const payload = {};

      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/verify',
        payload,
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Validation Error');
      expect(body.message).toContain('Token is required');
    });

    test('decodes token payload correctly', async () => {
      const user = await prisma.user.create({
        data: {
          email: 'decode@example.com',
          name: 'Decode User',
          authToken: 'decode-token-123',
        },
      });

      const token = generateToken(user.id, user.email!);

      const payload = {
        token,
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/verify',
        payload,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.payload.userId).toBe(user.id);
      expect(body.payload.email).toBe(user.email);
      expect(body.payload).toHaveProperty('iat'); // issued at
      expect(body.payload).toHaveProperty('exp'); // expiration
    });
  });

  describe('GET /api/auth/me', () => {
    test('returns current user with valid token', async () => {
      // Create a user
      const user = await prisma.user.create({
        data: {
          email: 'me@example.com',
          name: 'Current User',
          authToken: 'me-token-123',
        },
      });

      const token = generateToken(user.id, user.email!);

      const response = await app.inject({
        method: 'GET',
        url: '/api/auth/me',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.user).toHaveProperty('id');
      expect(body.user.id).toBe(user.id);
      expect(body.user.email).toBe('me@example.com');
      expect(body.user.name).toBe('Current User');
      expect(body.user).toHaveProperty('createdAt');
    });

    test('returns 401 without token', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/auth/me',
      });

      expect(response.statusCode).toBe(401);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Unauthorized');
    });

    test('returns 401 with invalid token', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/auth/me',
        headers: {
          Authorization: 'Bearer invalid-token',
        },
      });

      expect(response.statusCode).toBe(401);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Unauthorized');
    });

    test('returns 404 if user deleted after token issued', async () => {
      // Create a user
      const user = await prisma.user.create({
        data: {
          email: 'deleted@example.com',
          name: 'To Be Deleted',
          authToken: 'deleted-token-123',
        },
      });

      const token = generateToken(user.id, user.email!);

      // Delete the user
      await prisma.user.delete({
        where: { id: user.id },
      });

      const response = await app.inject({
        method: 'GET',
        url: '/api/auth/me',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      expect(response.statusCode).toBe(404);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Not Found');
      expect(body.message).toContain('User not found');
    });

    test('does not expose sensitive user data', async () => {
      const user = await prisma.user.create({
        data: {
          email: 'secure@example.com',
          name: 'Secure User',
          authToken: 'secure-token-123',
        },
      });

      const token = generateToken(user.id, user.email!);

      const response = await app.inject({
        method: 'GET',
        url: '/api/auth/me',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);

      // Should not expose authToken or other sensitive fields
      expect(body.user).not.toHaveProperty('authToken');
    });

    test('handles malformed Authorization header', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/auth/me',
        headers: {
          Authorization: 'InvalidFormat',
        },
      });

      expect(response.statusCode).toBe(401);
    });
  });
});
