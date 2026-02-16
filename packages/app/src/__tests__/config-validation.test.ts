import { describe, test, expect } from 'vitest';
import config from '../config';

describe('Frontend Configuration Validation', () => {
  describe('API URL Configuration', () => {
    test('API_URL matches backend port', () => {
      expect(config.API_URL).toBe('http://localhost:3001');
    });

    test('no hardcoded wrong ports', () => {
      // Ensure we're not using port 9876 (the critical bug from spec)
      expect(config.API_URL).not.toContain(':9876');
    });

    test('API_URL is properly formatted', () => {
      expect(config.API_URL).toMatch(/^https?:\/\//);
    });

    test('API_URL does not have trailing slash', () => {
      expect(config.API_URL).not.toMatch(/\/$/);
    });
  });

  describe('WebSocket Configuration', () => {
    test('Socket.io connects to correct port', () => {
      expect(config.WS_URL).toBe('http://localhost:3001');
    });

    test('WS_URL matches API_URL', () => {
      expect(config.WS_URL).toBe(config.API_URL);
    });

    test('no hardcoded wrong ports in WS_URL', () => {
      expect(config.WS_URL).not.toContain(':9876');
    });
  });

  describe('General Configuration', () => {
    test('all required config fields are defined', () => {
      expect(config.API_URL).toBeDefined();
      expect(config.WS_URL).toBeDefined();
      expect(config.APP_NAME).toBeDefined();
      expect(config.APP_VERSION).toBeDefined();
    });

    test('app name is set', () => {
      expect(config.APP_NAME).toBe('Caleo');
    });

    test('app version is set', () => {
      expect(config.APP_VERSION).toBeTruthy();
      expect(config.APP_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
    });
  });

  describe('Backend Connectivity', () => {
    test('backend and frontend configs align', () => {
      // Frontend should connect to port 3001
      expect(config.API_URL).toContain(':3001');
      expect(config.WS_URL).toContain(':3001');
    });
  });
});
