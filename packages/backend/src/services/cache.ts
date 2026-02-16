import redisService from './redis';

/**
 * Cache service with graceful fallback when Redis is unavailable
 */
class CacheService {
  private enabled: boolean = false;

  /**
   * Initialize cache service
   */
  async initialize(): Promise<void> {
    try {
      await redisService.connect();
      this.enabled = true;
      console.log('✅ Cache service initialized with Redis');
    } catch (error) {
      console.warn('⚠️  Cache service running without Redis - direct DB access only');
      this.enabled = false;
    }
  }

  /**
   * Get cached session data
   */
  async getSession(sessionId: string): Promise<any | null> {
    if (!this.enabled) {
      return null; // Fallback to DB
    }

    try {
      const key = `session:${sessionId}`;
      const data = await redisService.get(key);
      if (data) {
        return JSON.parse(data);
      }
      return null;
    } catch (error) {
      console.error('Cache get error:', error);
      return null; // Fallback to DB on error
    }
  }

  /**
   * Cache session data with 1 hour expiration
   */
  async setSession(sessionId: string, sessionData: any): Promise<void> {
    if (!this.enabled) {
      return; // Skip caching if Redis unavailable
    }

    try {
      const key = `session:${sessionId}`;
      const value = JSON.stringify(sessionData);
      await redisService.set(key, value, 3600); // 1 hour TTL
    } catch (error) {
      console.error('Cache set error:', error);
      // Don't throw - caching is optional
    }
  }

  /**
   * Invalidate cached session
   */
  async invalidateSession(sessionId: string): Promise<void> {
    if (!this.enabled) {
      return;
    }

    try {
      const key = `session:${sessionId}`;
      await redisService.delete(key);
    } catch (error) {
      console.error('Cache invalidate error:', error);
    }
  }

  /**
   * Get cached device data
   */
  async getDevice(deviceId: string): Promise<any | null> {
    if (!this.enabled) {
      return null;
    }

    try {
      const key = `device:${deviceId}`;
      const data = await redisService.get(key);
      if (data) {
        return JSON.parse(data);
      }
      return null;
    } catch (error) {
      console.error('Cache get error:', error);
      return null;
    }
  }

  /**
   * Cache device data with 30 minute expiration
   */
  async setDevice(deviceId: string, deviceData: any): Promise<void> {
    if (!this.enabled) {
      return;
    }

    try {
      const key = `device:${deviceId}`;
      const value = JSON.stringify(deviceData);
      await redisService.set(key, value, 1800); // 30 minutes TTL
    } catch (error) {
      console.error('Cache set error:', error);
    }
  }

  /**
   * Invalidate cached device
   */
  async invalidateDevice(deviceId: string): Promise<void> {
    if (!this.enabled) {
      return;
    }

    try {
      const key = `device:${deviceId}`;
      await redisService.delete(key);
    } catch (error) {
      console.error('Cache invalidate error:', error);
    }
  }

  /**
   * Get cached messages for a session
   */
  async getMessages(sessionId: string): Promise<any[] | null> {
    if (!this.enabled) {
      return null;
    }

    try {
      const key = `messages:${sessionId}`;
      const data = await redisService.get(key);
      if (data) {
        return JSON.parse(data);
      }
      return null;
    } catch (error) {
      console.error('Cache get error:', error);
      return null;
    }
  }

  /**
   * Cache messages with 5 minute expiration
   */
  async setMessages(sessionId: string, messages: any[]): Promise<void> {
    if (!this.enabled) {
      return;
    }

    try {
      const key = `messages:${sessionId}`;
      const value = JSON.stringify(messages);
      await redisService.set(key, value, 300); // 5 minutes TTL
    } catch (error) {
      console.error('Cache set error:', error);
    }
  }

  /**
   * Invalidate cached messages
   */
  async invalidateMessages(sessionId: string): Promise<void> {
    if (!this.enabled) {
      return;
    }

    try {
      const key = `messages:${sessionId}`;
      await redisService.delete(key);
    } catch (error) {
      console.error('Cache invalidate error:', error);
    }
  }

  /**
   * Check if cache is enabled
   */
  isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Get cache status
   */
  async getStatus(): Promise<{ enabled: boolean; healthy: boolean }> {
    if (!this.enabled) {
      return { enabled: false, healthy: false };
    }

    const health = await redisService.healthCheck();
    return {
      enabled: true,
      healthy: health.status === 'ok',
    };
  }
}

// Export singleton instance
export const cacheService = new CacheService();
export default cacheService;
