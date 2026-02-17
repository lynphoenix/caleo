/**
 * Jest Test Setup File
 *
 * This file runs before all tests to configure the test environment.
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs';
import * as path from 'path';

const execAsync = promisify(exec);

// Set test environment variables BEFORE importing any modules
process.env.NODE_ENV = 'test';
process.env.PORT = '3001';
process.env.DATABASE_URL = 'file:./test.db';
process.env.JWT_SECRET = 'test-jwt-secret-key';
process.env.CORS_ORIGIN = 'http://localhost:8085';
process.env.REDIS_URL = 'redis://localhost:6379'; // Keep Redis URL

// Increase timeout for integration tests
jest.setTimeout(30000);

// Setup test database before all tests
beforeAll(async () => {
  const testDbPath = path.join(__dirname, '../../test.db');

  // Remove existing test database if it exists
  if (fs.existsSync(testDbPath)) {
    fs.unlinkSync(testDbPath);
  }

  // Run Prisma migrations for test database
  try {
    await execAsync('npx prisma migrate deploy', {
      cwd: path.join(__dirname, '../..'),
      env: { ...process.env, DATABASE_URL: 'file:./test.db' },
    });
  } catch (error) {
    console.error('Failed to run migrations for test database:', error);
    throw error;
  }
});

// Clean up test database after all tests
afterAll(async () => {
  const testDbPath = path.join(__dirname, '../../test.db');
  if (fs.existsSync(testDbPath)) {
    fs.unlinkSync(testDbPath);
  }
});

// Mock console methods to reduce noise in test output (optional)
global.console = {
  ...console,
  // Keep error and warn for debugging
  // log: jest.fn(),
  // debug: jest.fn(),
  // info: jest.fn(),
};
