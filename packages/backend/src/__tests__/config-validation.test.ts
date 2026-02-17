import config from '../config';

describe('Backend Configuration Validation', () => {
  describe('Port Configuration', () => {
    test('backend port is 3001', () => {
      expect(config.PORT).toBe(3001);
    });

    test('port is a valid number', () => {
      expect(typeof config.PORT).toBe('number');
      expect(config.PORT).toBeGreaterThan(0);
      expect(config.PORT).toBeLessThan(65536);
    });
  });

  describe('CORS Configuration', () => {
    test('CORS allows frontend origin', () => {
      expect(config.CORS_ORIGIN).toContain('http://localhost:8085');
    });

    test('CORS origin is properly formatted', () => {
      expect(config.CORS_ORIGIN).toMatch(/^https?:\/\//);
    });
  });

  describe('General Configuration', () => {
    test('no hardcoded wrong ports', () => {
      // Ensure we're not using port 9876 (the bug mentioned in spec)
      expect(config.PORT).not.toBe(9876);
      expect(config.CORS_ORIGIN).not.toContain(':9876');
    });

    test('all required config fields are defined', () => {
      expect(config.PORT).toBeDefined();
      expect(config.NODE_ENV).toBeDefined();
      expect(config.DATABASE_URL).toBeDefined();
      expect(config.REDIS_URL).toBeDefined();
      expect(config.JWT_SECRET).toBeDefined();
      expect(config.JWT_EXPIRES_IN).toBeDefined();
      expect(config.CORS_ORIGIN).toBeDefined();
      expect(config.SOCKET_IO_PATH).toBeDefined();
    });

    test('JWT secret is set', () => {
      expect(config.JWT_SECRET).toBeTruthy();
      expect(config.JWT_SECRET.length).toBeGreaterThan(10);
    });

    test('database URL is valid', () => {
      expect(config.DATABASE_URL).toBeTruthy();
      expect(
        config.DATABASE_URL.startsWith('file:') || config.DATABASE_URL.startsWith('postgresql://')
      ).toBe(true);
    });

    test('NODE_ENV is a valid environment', () => {
      const validEnvs = ['development', 'production', 'test'];
      expect(validEnvs).toContain(config.NODE_ENV);
    });

    test('REDIS_URL is properly formatted', () => {
      expect(config.REDIS_URL).toMatch(/^redis:\/\//);
    });

    test('SOCKET_IO_PATH starts with slash', () => {
      expect(config.SOCKET_IO_PATH).toMatch(/^\//);
    });

    test('PORT is within valid range', () => {
      expect(config.PORT).toBeGreaterThanOrEqual(1024);
      expect(config.PORT).toBeLessThanOrEqual(65535);
    });
  });
});
