/**
 * Jest Test Setup File
 *
 * This file runs before all tests to configure the test environment.
 */

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.PORT = '3001';
process.env.DATABASE_URL = 'file:./test.db';
process.env.JWT_SECRET = 'test-jwt-secret-key';
process.env.CORS_ORIGIN = 'http://localhost:8085';

// Increase timeout for integration tests
jest.setTimeout(10000);

// Mock console methods to reduce noise in test output (optional)
global.console = {
  ...console,
  // Keep error and warn for debugging
  // log: jest.fn(),
  // debug: jest.fn(),
  // info: jest.fn(),
};
