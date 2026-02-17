import { redisService } from '../services/redis';

// Mock the redis client
jest.mock('redis', () => {
  const mockClient = {
    connect: jest.fn(),
    quit: jest.fn(),
    ping: jest.fn(),
    get: jest.fn(),
    set: jest.fn(),
    setEx: jest.fn(),
    del: jest.fn(),
    expire: jest.fn(),
    ttl: jest.fn(),
    exists: jest.fn(),
    keys: jest.fn(),
    on: jest.fn(),
  };

  return {
    createClient: jest.fn(() => mockClient),
  };
});

describe('RedisService', () => {
  let mockClient: any;

  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();

    // Get the mock client
    const redis = require('redis');
    mockClient = redis.createClient();

    // Setup default mock implementations
    mockClient.connect.mockResolvedValue(undefined);
    mockClient.quit.mockResolvedValue(undefined);
    mockClient.ping.mockResolvedValue('PONG');
    mockClient.get.mockResolvedValue(null);
    mockClient.set.mockResolvedValue('OK');
    mockClient.setEx.mockResolvedValue('OK');
    mockClient.del.mockResolvedValue(1);
    mockClient.expire.mockResolvedValue(true);
    mockClient.ttl.mockResolvedValue(-1);
    mockClient.exists.mockResolvedValue(0);
    mockClient.keys.mockResolvedValue([]);
  });

  afterEach(async () => {
    // Disconnect after each test
    await redisService.disconnect();
  });

  describe('connect', () => {
    test('establishes Redis connection successfully', async () => {
      await redisService.connect();

      expect(mockClient.connect).toHaveBeenCalled();
    });

    test('returns existing connection if already connected', async () => {
      await redisService.connect();
      await redisService.connect();

      // connect should only be called once
      expect(mockClient.connect).toHaveBeenCalledTimes(1);
    });

    test('returns existing promise if connection in progress', async () => {
      const promise1 = redisService.connect();
      const promise2 = redisService.connect();

      expect(promise1).toBe(promise2);
      await promise1;
    });

    test('handles connection errors gracefully', async () => {
      mockClient.connect.mockRejectedValueOnce(new Error('Connection failed'));

      await expect(redisService.connect()).rejects.toThrow('Connection failed');
    });

    test('sets up error event handler', async () => {
      await redisService.connect();

      expect(mockClient.on).toHaveBeenCalledWith('error', expect.any(Function));
    });

    test('sets up connect event handler', async () => {
      await redisService.connect();

      expect(mockClient.on).toHaveBeenCalledWith('connect', expect.any(Function));
    });

    test('sets up ready event handler', async () => {
      await redisService.connect();

      expect(mockClient.on).toHaveBeenCalledWith('ready', expect.any(Function));
    });

    test('sets up reconnecting event handler', async () => {
      await redisService.connect();

      expect(mockClient.on).toHaveBeenCalledWith('reconnecting', expect.any(Function));
    });

    test('sets up end event handler', async () => {
      await redisService.connect();

      expect(mockClient.on).toHaveBeenCalledWith('end', expect.any(Function));
    });
  });

  describe('disconnect', () => {
    test('disconnects from Redis gracefully', async () => {
      await redisService.connect();
      await redisService.disconnect();

      expect(mockClient.quit).toHaveBeenCalled();
    });

    test('handles disconnect errors without throwing', async () => {
      await redisService.connect();
      mockClient.quit.mockRejectedValueOnce(new Error('Quit failed'));

      await expect(redisService.disconnect()).resolves.toBeUndefined();
    });

    test('does nothing if not connected', async () => {
      await redisService.disconnect();

      expect(mockClient.quit).not.toHaveBeenCalled();
    });
  });

  describe('healthCheck', () => {
    test('returns ok status when Redis is healthy', async () => {
      await redisService.connect();

      const result = await redisService.healthCheck();

      expect(result.status).toBe('ok');
      expect(mockClient.ping).toHaveBeenCalled();
    });

    test('returns error status when not connected', async () => {
      const result = await redisService.healthCheck();

      expect(result.status).toBe('error');
      expect(result.message).toBe('Not connected to Redis');
    });

    test('returns error status when PING fails', async () => {
      await redisService.connect();
      mockClient.ping.mockRejectedValueOnce(new Error('PING failed'));

      const result = await redisService.healthCheck();

      expect(result.status).toBe('error');
      expect(result.message).toBe('PING failed');
    });

    test('returns error status when PING returns unexpected response', async () => {
      await redisService.connect();
      mockClient.ping.mockResolvedValueOnce('UNEXPECTED');

      const result = await redisService.healthCheck();

      expect(result.status).toBe('error');
      expect(result.message).toBe('Unexpected PING response');
    });
  });

  describe('get', () => {
    test('retrieves value from Redis', async () => {
      await redisService.connect();
      mockClient.get.mockResolvedValueOnce('test-value');

      const value = await redisService.get('test-key');

      expect(value).toBe('test-value');
      expect(mockClient.get).toHaveBeenCalledWith('test-key');
    });

    test('returns null when key does not exist', async () => {
      await redisService.connect();
      mockClient.get.mockResolvedValueOnce(null);

      const value = await redisService.get('nonexistent-key');

      expect(value).toBeNull();
    });

    test('throws error when not connected', async () => {
      await expect(redisService.get('test-key')).rejects.toThrow('Redis client not connected');
    });
  });

  describe('set', () => {
    test('sets value in Redis without expiration', async () => {
      await redisService.connect();

      await redisService.set('test-key', 'test-value');

      expect(mockClient.set).toHaveBeenCalledWith('test-key', 'test-value');
    });

    test('sets value in Redis with expiration', async () => {
      await redisService.connect();

      await redisService.set('test-key', 'test-value', 3600);

      expect(mockClient.setEx).toHaveBeenCalledWith('test-key', 3600, 'test-value');
    });

    test('throws error when not connected', async () => {
      await expect(redisService.set('test-key', 'test-value')).rejects.toThrow(
        'Redis client not connected'
      );
    });
  });

  describe('delete', () => {
    test('deletes key from Redis', async () => {
      await redisService.connect();

      await redisService.delete('test-key');

      expect(mockClient.del).toHaveBeenCalledWith('test-key');
    });

    test('throws error when not connected', async () => {
      await expect(redisService.delete('test-key')).rejects.toThrow('Redis client not connected');
    });
  });

  describe('expire', () => {
    test('sets expiration on key', async () => {
      await redisService.connect();
      mockClient.expire.mockResolvedValueOnce(true);

      const result = await redisService.expire('test-key', 3600);

      expect(result).toBe(true);
      expect(mockClient.expire).toHaveBeenCalledWith('test-key', 3600);
    });

    test('throws error when not connected', async () => {
      await expect(redisService.expire('test-key', 3600)).rejects.toThrow(
        'Redis client not connected'
      );
    });
  });

  describe('ttl', () => {
    test('returns time-to-live for key', async () => {
      await redisService.connect();
      mockClient.ttl.mockResolvedValueOnce(3600);

      const ttl = await redisService.ttl('test-key');

      expect(ttl).toBe(3600);
      expect(mockClient.ttl).toHaveBeenCalledWith('test-key');
    });

    test('throws error when not connected', async () => {
      await expect(redisService.ttl('test-key')).rejects.toThrow('Redis client not connected');
    });
  });

  describe('exists', () => {
    test('returns true when key exists', async () => {
      await redisService.connect();
      mockClient.exists.mockResolvedValueOnce(1);

      const exists = await redisService.exists('test-key');

      expect(exists).toBe(true);
    });

    test('returns false when key does not exist', async () => {
      await redisService.connect();
      mockClient.exists.mockResolvedValueOnce(0);

      const exists = await redisService.exists('nonexistent-key');

      expect(exists).toBe(false);
    });

    test('throws error when not connected', async () => {
      await expect(redisService.exists('test-key')).rejects.toThrow('Redis client not connected');
    });
  });

  describe('keys', () => {
    test('returns keys matching pattern', async () => {
      await redisService.connect();
      mockClient.keys.mockResolvedValueOnce(['key1', 'key2', 'key3']);

      const keys = await redisService.keys('test:*');

      expect(keys).toEqual(['key1', 'key2', 'key3']);
      expect(mockClient.keys).toHaveBeenCalledWith('test:*');
    });

    test('returns empty array when no keys match', async () => {
      await redisService.connect();
      mockClient.keys.mockResolvedValueOnce([]);

      const keys = await redisService.keys('nonexistent:*');

      expect(keys).toEqual([]);
    });

    test('throws error when not connected', async () => {
      await expect(redisService.keys('test:*')).rejects.toThrow('Redis client not connected');
    });
  });

  describe('getStatus', () => {
    test('returns connection status when connected', async () => {
      await redisService.connect();

      const status = redisService.getStatus();

      expect(status.connected).toBe(true);
      expect(status.url).toBeTruthy();
    });

    test('returns connection status when disconnected', () => {
      const status = redisService.getStatus();

      expect(status.connected).toBe(false);
      expect(status.url).toBeTruthy();
    });
  });
});
