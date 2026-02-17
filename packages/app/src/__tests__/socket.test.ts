import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

// Mock socket.io-client before importing socket service
vi.mock('socket.io-client', () => {
  const mockSocketInstance = {
    connected: false,
    on: vi.fn(),
    off: vi.fn(),
    emit: vi.fn(),
    disconnect: vi.fn(),
  };

  return {
    io: vi.fn(() => mockSocketInstance),
    Socket: vi.fn(),
  };
});

// Import after mocking
import socketService from '../services/socket';
import { io } from 'socket.io-client';

// Get mock references
const mockIo = io as any;
const getMockSocket = () => {
  // Return the first call's return value, or call it if never called
  if (mockIo.mock.results.length > 0) {
    return mockIo.mock.results[mockIo.mock.results.length - 1].value;
  }
  return mockIo();
};

describe('SocketService', () => {
  let mockSocket: any;

  beforeEach(() => {
    // Clear all mocks
    vi.clearAllMocks();

    // Disconnect to reset state
    socketService.disconnect();

    // Get fresh mock socket
    mockSocket = getMockSocket();
    mockSocket.connected = false;
  });

  afterEach(() => {
    socketService.disconnect();
  });

  describe('connect', () => {
    it('should create socket connection with correct config', () => {
      socketService.connect();

      expect(mockIo).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          transports: ['websocket', 'polling'],
          reconnection: true,
          reconnectionDelay: 1000,
          reconnectionDelayMax: 5000,
          reconnectionAttempts: Infinity,
        })
      );
    });

    it('should set up event listeners', () => {
      socketService.connect();

      expect(mockSocket.on).toHaveBeenCalledWith('connect', expect.any(Function));
      expect(mockSocket.on).toHaveBeenCalledWith('disconnect', expect.any(Function));
      expect(mockSocket.on).toHaveBeenCalledWith('connect_error', expect.any(Function));
    });

    it('should emit device:auth when authToken provided', () => {
      socketService.connect('test-token');

      // Find and trigger connect handler
      const connectCall = mockSocket.on.mock.calls.find((call: any[]) => call[0] === 'connect');
      const connectHandler = connectCall?.[1];

      if (connectHandler) {
        connectHandler();
      }

      expect(mockSocket.emit).toHaveBeenCalledWith('device:auth', {
        authToken: 'test-token',
      });
    });

    it('should not connect if already connected', () => {
      mockSocket.connected = true;
      socketService.connect();

      mockIo.mockClear();
      socketService.connect();

      expect(mockIo).not.toHaveBeenCalled();
    });
  });

  describe('disconnect', () => {
    it('should disconnect socket', () => {
      socketService.connect();
      socketService.disconnect();

      expect(mockSocket.disconnect).toHaveBeenCalled();
    });

    it('should handle disconnect when socket is null', () => {
      expect(() => socketService.disconnect()).not.toThrow();
    });
  });

  describe('isConnected', () => {
    it('should return false when not connected', () => {
      expect(socketService.isConnected()).toBe(false);
    });

    it('should return true when connected', () => {
      socketService.connect();
      mockSocket.connected = true;

      // Trigger connect event
      const connectCall = mockSocket.on.mock.calls.find((call: any[]) => call[0] === 'connect');
      const connectHandler = connectCall?.[1];
      if (connectHandler) connectHandler();

      expect(socketService.isConnected()).toBe(true);
    });
  });

  describe('emit', () => {
    it('should emit event with data', () => {
      socketService.connect();

      socketService.emit('test:event', { key: 'value' });

      expect(mockSocket.emit).toHaveBeenCalledWith('test:event', { key: 'value' });
    });

    it('should not emit when socket not initialized', () => {
      socketService.emit('test:event', {});

      expect(mockSocket.emit).not.toHaveBeenCalled();
    });
  });

  describe('on and off', () => {
    it('should register event listener', () => {
      socketService.connect();
      const callback = vi.fn();

      socketService.on('test:event', callback);

      expect(mockSocket.on).toHaveBeenCalledWith('test:event', callback);
    });

    it('should remove event listener', () => {
      socketService.connect();
      const callback = vi.fn();

      socketService.off('test:event', callback);

      expect(mockSocket.off).toHaveBeenCalledWith('test:event', callback);
    });
  });

  describe('device events', () => {
    it('should register device event listeners', () => {
      socketService.connect();
      const callback = vi.fn();

      socketService.onDeviceRegistered(callback);
      socketService.onDeviceStatusChanged(callback);

      expect(mockSocket.on).toHaveBeenCalledWith('device:registered', callback);
      expect(mockSocket.on).toHaveBeenCalledWith('device:status', callback);
    });
  });

  describe('session events', () => {
    it('should register session event listeners', () => {
      socketService.connect();
      const callback = vi.fn();

      socketService.onSessionCreated(callback);
      socketService.onSessionStatusChanged(callback);

      expect(mockSocket.on).toHaveBeenCalledWith('session:created', callback);
      expect(mockSocket.on).toHaveBeenCalledWith('session:status', callback);
    });
  });

  describe('subscribeToSession', () => {
    it('should emit session:subscribe event', () => {
      socketService.connect();

      socketService.subscribeToSession('session-123');

      expect(mockSocket.emit).toHaveBeenCalledWith(
        'session:subscribe',
        { sessionId: 'session-123' },
        expect.any(Function)
      );
    });

    it('should call callback with error when socket not initialized', () => {
      const callback = vi.fn();

      socketService.subscribeToSession('session-123', callback);

      expect(callback).toHaveBeenCalledWith({
        success: false,
        error: 'Socket not initialized',
      });
    });
  });

  describe('unsubscribeFromSession', () => {
    it('should emit session:unsubscribe event', () => {
      socketService.connect();

      socketService.unsubscribeFromSession('session-123');

      expect(mockSocket.emit).toHaveBeenCalledWith(
        'session:unsubscribe',
        { sessionId: 'session-123' },
        undefined
      );
    });
  });

  describe('message events', () => {
    it('should register message event listeners', () => {
      socketService.connect();
      const callback = vi.fn();

      socketService.onMessageReceived(callback);
      socketService.onMessageStream(callback);

      expect(mockSocket.on).toHaveBeenCalledWith('message:received', callback);
      expect(mockSocket.on).toHaveBeenCalledWith('message:stream', callback);
    });
  });

  describe('permission events', () => {
    it('should register permission event listeners', () => {
      socketService.connect();
      const callback = vi.fn();

      socketService.onPermissionRequest(callback);
      socketService.onPermissionResponse(callback);

      expect(mockSocket.on).toHaveBeenCalledWith('permission:created', callback);
      expect(mockSocket.on).toHaveBeenCalledWith('permission:updated', callback);
    });
  });
});
