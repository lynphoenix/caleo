import cacheService from '../services/cache';
import redisService from '../services/redis';

// Mock the redis service
jest.mock('../services/redis', () => ({
  __esModule: true,
  default: {
    connect: jest.fn(),
    get: jest.fn(),
    set: jest.fn(),
    delete: jest.fn(),
    healthCheck: jest.fn(),
  },
}));

describe('Cache Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset cache to disabled state
    (cacheService as any).enabled = false;
  });

  describe('initialize', () => {
    test('enables cache when Redis connects successfully', async () => {
      (redisService.connect as jest.Mock).mockResolvedValue(undefined);

      await cacheService.initialize();

      expect(redisService.connect).toHaveBeenCalled();
      expect(cacheService.isEnabled()).toBe(true);
    });

    test('disables cache when Redis connection fails', async () => {
      (redisService.connect as jest.Mock).mockRejectedValue(new Error('Connection failed'));

      await cacheService.initialize();

      expect(redisService.connect).toHaveBeenCalled();
      expect(cacheService.isEnabled()).toBe(false);
    });
  });

  describe('isEnabled', () => {
    test('returns false when cache is disabled', () => {
      expect(cacheService.isEnabled()).toBe(false);
    });

    test('returns true when cache is enabled', async () => {
      (redisService.connect as jest.Mock).mockResolvedValue(undefined);
      await cacheService.initialize();

      expect(cacheService.isEnabled()).toBe(true);
    });
  });

  describe('Session caching (disabled)', () => {
    test('getSession returns null when cache disabled', async () => {
      const result = await cacheService.getSession('session-123');
      expect(result).toBeNull();
      expect(redisService.get).not.toHaveBeenCalled();
    });

    test('setSession does nothing when cache disabled', async () => {
      await cacheService.setSession('session-123', { data: 'test' });
      expect(redisService.set).not.toHaveBeenCalled();
    });

    test('invalidateSession does nothing when cache disabled', async () => {
      await cacheService.invalidateSession('session-123');
      expect(redisService.delete).not.toHaveBeenCalled();
    });
  });

  describe('Session caching (enabled)', () => {
    beforeEach(async () => {
      (redisService.connect as jest.Mock).mockResolvedValue(undefined);
      await cacheService.initialize();
    });

    test('getSession retrieves and parses cached data', async () => {
      const mockData = { id: 'session-123', title: 'Test Session' };
      (redisService.get as jest.Mock).mockResolvedValue(JSON.stringify(mockData));

      const result = await cacheService.getSession('session-123');

      expect(redisService.get).toHaveBeenCalledWith('session:session-123');
      expect(result).toEqual(mockData);
    });

    test('getSession returns null when no cached data', async () => {
      (redisService.get as jest.Mock).mockResolvedValue(null);

      const result = await cacheService.getSession('session-123');

      expect(result).toBeNull();
    });

    test('getSession returns null on error', async () => {
      (redisService.get as jest.Mock).mockRejectedValue(new Error('Redis error'));

      const result = await cacheService.getSession('session-123');

      expect(result).toBeNull();
    });

    test('setSession stores data with 1 hour TTL', async () => {
      const sessionData = { id: 'session-123', title: 'Test' };

      await cacheService.setSession('session-123', sessionData);

      expect(redisService.set).toHaveBeenCalledWith(
        'session:session-123',
        JSON.stringify(sessionData),
        3600
      );
    });

    test('setSession handles errors gracefully', async () => {
      (redisService.set as jest.Mock).mockRejectedValue(new Error('Redis error'));

      // Should not throw
      await expect(cacheService.setSession('session-123', {})).resolves.not.toThrow();
    });

    test('invalidateSession deletes cached data', async () => {
      await cacheService.invalidateSession('session-123');

      expect(redisService.delete).toHaveBeenCalledWith('session:session-123');
    });

    test('invalidateSession handles errors gracefully', async () => {
      (redisService.delete as jest.Mock).mockRejectedValue(new Error('Redis error'));

      await expect(cacheService.invalidateSession('session-123')).resolves.not.toThrow();
    });
  });

  describe('Device caching (disabled)', () => {
    test('getDevice returns null when cache disabled', async () => {
      const result = await cacheService.getDevice('device-456');
      expect(result).toBeNull();
      expect(redisService.get).not.toHaveBeenCalled();
    });

    test('setDevice does nothing when cache disabled', async () => {
      await cacheService.setDevice('device-456', { hostname: 'test' });
      expect(redisService.set).not.toHaveBeenCalled();
    });

    test('invalidateDevice does nothing when cache disabled', async () => {
      await cacheService.invalidateDevice('device-456');
      expect(redisService.delete).not.toHaveBeenCalled();
    });
  });

  describe('Device caching (enabled)', () => {
    beforeEach(async () => {
      (redisService.connect as jest.Mock).mockResolvedValue(undefined);
      await cacheService.initialize();
    });

    test('getDevice retrieves and parses cached data', async () => {
      const mockData = { id: 'device-456', hostname: 'Test-Device' };
      (redisService.get as jest.Mock).mockResolvedValue(JSON.stringify(mockData));

      const result = await cacheService.getDevice('device-456');

      expect(redisService.get).toHaveBeenCalledWith('device:device-456');
      expect(result).toEqual(mockData);
    });

    test('getDevice returns null when no cached data', async () => {
      (redisService.get as jest.Mock).mockResolvedValue(null);

      const result = await cacheService.getDevice('device-456');

      expect(result).toBeNull();
    });

    test('getDevice returns null on error', async () => {
      (redisService.get as jest.Mock).mockRejectedValue(new Error('Redis error'));

      const result = await cacheService.getDevice('device-456');

      expect(result).toBeNull();
    });

    test('setDevice stores data with 30 minute TTL', async () => {
      const deviceData = { id: 'device-456', hostname: 'Test' };

      await cacheService.setDevice('device-456', deviceData);

      expect(redisService.set).toHaveBeenCalledWith(
        'device:device-456',
        JSON.stringify(deviceData),
        1800
      );
    });

    test('setDevice handles errors gracefully', async () => {
      (redisService.set as jest.Mock).mockRejectedValue(new Error('Redis error'));

      await expect(cacheService.setDevice('device-456', {})).resolves.not.toThrow();
    });

    test('invalidateDevice deletes cached data', async () => {
      await cacheService.invalidateDevice('device-456');

      expect(redisService.delete).toHaveBeenCalledWith('device:device-456');
    });

    test('invalidateDevice handles errors gracefully', async () => {
      (redisService.delete as jest.Mock).mockRejectedValue(new Error('Redis error'));

      await expect(cacheService.invalidateDevice('device-456')).resolves.not.toThrow();
    });
  });

  describe('Messages caching (disabled)', () => {
    test('getMessages returns null when cache disabled', async () => {
      const result = await cacheService.getMessages('session-789');
      expect(result).toBeNull();
      expect(redisService.get).not.toHaveBeenCalled();
    });

    test('setMessages does nothing when cache disabled', async () => {
      await cacheService.setMessages('session-789', []);
      expect(redisService.set).not.toHaveBeenCalled();
    });

    test('invalidateMessages does nothing when cache disabled', async () => {
      await cacheService.invalidateMessages('session-789');
      expect(redisService.delete).not.toHaveBeenCalled();
    });
  });

  describe('Messages caching (enabled)', () => {
    beforeEach(async () => {
      (redisService.connect as jest.Mock).mockResolvedValue(undefined);
      await cacheService.initialize();
    });

    test('getMessages retrieves and parses cached array', async () => {
      const mockMessages = [
        { id: '1', content: 'Hello' },
        { id: '2', content: 'World' },
      ];
      (redisService.get as jest.Mock).mockResolvedValue(JSON.stringify(mockMessages));

      const result = await cacheService.getMessages('session-789');

      expect(redisService.get).toHaveBeenCalledWith('messages:session-789');
      expect(result).toEqual(mockMessages);
    });

    test('getMessages returns null when no cached data', async () => {
      (redisService.get as jest.Mock).mockResolvedValue(null);

      const result = await cacheService.getMessages('session-789');

      expect(result).toBeNull();
    });

    test('getMessages returns null on error', async () => {
      (redisService.get as jest.Mock).mockRejectedValue(new Error('Redis error'));

      const result = await cacheService.getMessages('session-789');

      expect(result).toBeNull();
    });

    test('setMessages stores array with 5 minute TTL', async () => {
      const messages = [{ id: '1', content: 'Test' }];

      await cacheService.setMessages('session-789', messages);

      expect(redisService.set).toHaveBeenCalledWith(
        'messages:session-789',
        JSON.stringify(messages),
        300
      );
    });

    test('setMessages handles errors gracefully', async () => {
      (redisService.set as jest.Mock).mockRejectedValue(new Error('Redis error'));

      await expect(cacheService.setMessages('session-789', [])).resolves.not.toThrow();
    });

    test('invalidateMessages deletes cached data', async () => {
      await cacheService.invalidateMessages('session-789');

      expect(redisService.delete).toHaveBeenCalledWith('messages:session-789');
    });

    test('invalidateMessages handles errors gracefully', async () => {
      (redisService.delete as jest.Mock).mockRejectedValue(new Error('Redis error'));

      await expect(cacheService.invalidateMessages('session-789')).resolves.not.toThrow();
    });
  });

  describe('getStatus', () => {
    test('returns disabled status when cache is disabled', async () => {
      const status = await cacheService.getStatus();

      expect(status).toEqual({
        enabled: false,
        healthy: false,
      });
    });

    test('returns healthy status when Redis is ok', async () => {
      (redisService.connect as jest.Mock).mockResolvedValue(undefined);
      (redisService.healthCheck as jest.Mock).mockResolvedValue({ status: 'ok' });

      await cacheService.initialize();
      const status = await cacheService.getStatus();

      expect(status).toEqual({
        enabled: true,
        healthy: true,
      });
    });

    test('returns unhealthy status when Redis is down', async () => {
      (redisService.connect as jest.Mock).mockResolvedValue(undefined);
      (redisService.healthCheck as jest.Mock).mockResolvedValue({ status: 'error' });

      await cacheService.initialize();
      const status = await cacheService.getStatus();

      expect(status).toEqual({
        enabled: true,
        healthy: false,
      });
    });
  });
});
