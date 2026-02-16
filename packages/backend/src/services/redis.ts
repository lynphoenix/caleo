import { createClient, RedisClientType } from 'redis';
import config from '../config';

class RedisService {
  private client: RedisClientType | null = null;
  private isConnected: boolean = false;
  private connectionPromise: Promise<void> | null = null;

  /**
   * Initialize Redis connection
   */
  async connect(): Promise<void> {
    // If already connecting, return existing promise
    if (this.connectionPromise) {
      return this.connectionPromise;
    }

    // If already connected, return immediately
    if (this.isConnected && this.client) {
      return Promise.resolve();
    }

    this.connectionPromise = this._connect();
    return this.connectionPromise;
  }

  private async _connect(): Promise<void> {
    try {
      console.log('🔄 Connecting to Redis...');

      this.client = createClient({
        url: config.REDIS_URL,
        socket: {
          reconnectStrategy: (retries) => {
            if (retries > 10) {
              console.error('❌ Redis: Too many reconnection attempts, giving up');
              return new Error('Too many reconnection attempts');
            }
            // Exponential backoff: 50ms, 100ms, 200ms, 400ms, 800ms, 1600ms (max)
            const delay = Math.min(50 * Math.pow(2, retries), 1600);
            console.log(`🔄 Redis: Reconnecting in ${delay}ms (attempt ${retries + 1})`);
            return delay;
          },
        },
      });

      // Error handler
      this.client.on('error', (err) => {
        console.error('❌ Redis Client Error:', err.message);
        this.isConnected = false;
      });

      // Connection established
      this.client.on('connect', () => {
        console.log('🔄 Redis: Connection established');
      });

      // Ready to use
      this.client.on('ready', () => {
        console.log('✅ Redis: Client ready');
        this.isConnected = true;
      });

      // Reconnecting
      this.client.on('reconnecting', () => {
        console.log('🔄 Redis: Reconnecting...');
        this.isConnected = false;
      });

      // Disconnected
      this.client.on('end', () => {
        console.log('⚠️  Redis: Connection closed');
        this.isConnected = false;
      });

      await this.client.connect();
      console.log('✅ Redis connected successfully');
      this.isConnected = true;
    } catch (error) {
      console.error('❌ Failed to connect to Redis:', error);
      this.isConnected = false;
      this.connectionPromise = null;
      throw error;
    }
  }

  /**
   * Disconnect from Redis
   */
  async disconnect(): Promise<void> {
    if (this.client) {
      try {
        await this.client.quit();
        console.log('✅ Redis disconnected gracefully');
      } catch (error) {
        console.error('❌ Error disconnecting from Redis:', error);
      }
      this.client = null;
      this.isConnected = false;
      this.connectionPromise = null;
    }
  }

  /**
   * Check if Redis is connected and healthy
   */
  async healthCheck(): Promise<{ status: 'ok' | 'error'; message?: string }> {
    if (!this.client || !this.isConnected) {
      return { status: 'error', message: 'Not connected to Redis' };
    }

    try {
      // Test with PING command
      const result = await this.client.ping();
      if (result === 'PONG') {
        return { status: 'ok' };
      }
      return { status: 'error', message: 'Unexpected PING response' };
    } catch (error: any) {
      return { status: 'error', message: error.message };
    }
  }

  /**
   * Get a value from Redis
   */
  async get(key: string): Promise<string | null> {
    if (!this.client || !this.isConnected) {
      throw new Error('Redis client not connected');
    }
    return await this.client.get(key);
  }

  /**
   * Set a value in Redis with optional expiration
   * @param key - The key to set
   * @param value - The value to store
   * @param expiresInSeconds - Optional expiration time in seconds
   */
  async set(key: string, value: string, expiresInSeconds?: number): Promise<void> {
    if (!this.client || !this.isConnected) {
      throw new Error('Redis client not connected');
    }

    if (expiresInSeconds) {
      await this.client.setEx(key, expiresInSeconds, value);
    } else {
      await this.client.set(key, value);
    }
  }

  /**
   * Delete a key from Redis
   */
  async delete(key: string): Promise<void> {
    if (!this.client || !this.isConnected) {
      throw new Error('Redis client not connected');
    }
    await this.client.del(key);
  }

  /**
   * Set expiration on a key
   */
  async expire(key: string, seconds: number): Promise<boolean> {
    if (!this.client || !this.isConnected) {
      throw new Error('Redis client not connected');
    }
    return await this.client.expire(key, seconds);
  }

  /**
   * Get time-to-live for a key
   */
  async ttl(key: string): Promise<number> {
    if (!this.client || !this.isConnected) {
      throw new Error('Redis client not connected');
    }
    return await this.client.ttl(key);
  }

  /**
   * Check if a key exists
   */
  async exists(key: string): Promise<boolean> {
    if (!this.client || !this.isConnected) {
      throw new Error('Redis client not connected');
    }
    const result = await this.client.exists(key);
    return result === 1;
  }

  /**
   * Get multiple keys matching a pattern
   */
  async keys(pattern: string): Promise<string[]> {
    if (!this.client || !this.isConnected) {
      throw new Error('Redis client not connected');
    }
    return await this.client.keys(pattern);
  }

  /**
   * Get connection status
   */
  getStatus(): { connected: boolean; url: string } {
    return {
      connected: this.isConnected,
      url: config.REDIS_URL,
    };
  }
}

// Export singleton instance
export const redisService = new RedisService();
export default redisService;
