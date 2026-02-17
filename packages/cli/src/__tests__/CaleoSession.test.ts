import { CaleoSession } from '../CaleoSession';
import { io, Socket } from 'socket.io-client';
import * as pty from 'node-pty';

// Mock dependencies
jest.mock('socket.io-client');
jest.mock('node-pty');
jest.mock('fs', () => ({
  ...jest.requireActual('fs'),
  existsSync: jest.fn(() => true),
  mkdirSync: jest.fn(),
  createWriteStream: jest.fn(() => ({
    write: jest.fn(),
    end: jest.fn(),
  })),
}));

describe('CaleoSession', () => {
  let mockSocket: Partial<Socket>;
  let mockPty: any;
  let session: CaleoSession;

  beforeEach(() => {
    // Mock Socket.io
    mockSocket = {
      on: jest.fn(),
      emit: jest.fn(),
      off: jest.fn(),
      disconnect: jest.fn(),
      connected: false,
    };
    (io as jest.Mock).mockReturnValue(mockSocket as Socket);

    // Mock node-pty
    mockPty = {
      on: jest.fn(),
      write: jest.fn(),
      kill: jest.fn(),
      pid: 12345,
    };
    (pty.spawn as jest.Mock).mockReturnValue(mockPty);

    // Mock fetch
    global.fetch = jest.fn(() =>
      Promise.resolve({
        ok: true,
        json: () =>
          Promise.resolve({
            device: { id: 'device-123', authToken: 'token-123' },
            session: { id: 'session-123', title: 'Test Session' },
            permission: { id: 'permission-123' },
          }),
      } as Response)
    );

    // Mock console methods
    jest.spyOn(console, 'log').mockImplementation();
    jest.spyOn(console, 'error').mockImplementation();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Feature 114: Device Registration', () => {
    it('should register device with backend on initialization', async () => {
      session = new CaleoSession('http://localhost:3001');

      // Simulate successful initialization
      await session['registerDevice']();

      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3001/api/devices/register',
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        })
      );
    });

    it('should handle device registration failure gracefully', async () => {
      global.fetch = jest.fn(() =>
        Promise.resolve({
          ok: false,
          statusText: 'Server Error',
        } as Response)
      );

      session = new CaleoSession('http://localhost:3001');

      await expect(session['registerDevice']()).rejects.toThrow();
    });

    it('should include hostname, platform, and type in registration', async () => {
      session = new CaleoSession('http://localhost:3001');
      await session['registerDevice']();

      const fetchCall = (global.fetch as jest.Mock).mock.calls[0];
      const requestBody = JSON.parse(fetchCall[1].body);

      expect(requestBody).toHaveProperty('hostname');
      expect(requestBody).toHaveProperty('platform');
      expect(requestBody).toHaveProperty('type');
      expect(requestBody.type).toBe('desktop');
    });
  });

  describe('Feature 115: Session Creation', () => {
    it('should create session after device registration', async () => {
      session = new CaleoSession('http://localhost:3001');
      await session['registerDevice']();

      // Mock fetch for session creation
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ session: { id: 'session-123' } }),
      });

      await session['createSession']();

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/sessions'),
        expect.objectContaining({
          method: 'POST',
        })
      );
    });

    it('should send device ID and session title when creating session', async () => {
      session = new CaleoSession('http://localhost:3001');
      session['deviceId'] = 'device-123';
      session['authToken'] = 'token-123';

      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ session: { id: 'session-123' } }),
      });

      await session['createSession']();

      const fetchCall = (global.fetch as jest.Mock).mock.calls[0];
      const requestBody = JSON.parse(fetchCall[1].body);

      expect(requestBody).toHaveProperty('title');
      expect(requestBody.title).toContain('Claude Code');
    });
  });

  describe('Feature 116: Output Streaming', () => {
    it('should emit output events via Socket.io', () => {
      session = new CaleoSession('http://localhost:3001');
      session['sessionId'] = 'session-123';
      session['socket'] = mockSocket as Socket;

      // Simulate PTY data
      const outputData = 'Hello from Claude Code\n';
      session['handlePTYData'](outputData);

      expect(mockSocket.emit).toHaveBeenCalledWith(
        'session:output',
        expect.objectContaining({
          sessionId: 'session-123',
          output: outputData,
        })
      );
    });

    it('should handle multiple output chunks', () => {
      session = new CaleoSession('http://localhost:3001');
      session['sessionId'] = 'session-123';
      session['socket'] = mockSocket as Socket;

      const chunks = ['Line 1\n', 'Line 2\n', 'Line 3\n'];
      chunks.forEach((chunk) => session['handlePTYData'](chunk));

      expect(mockSocket.emit).toHaveBeenCalledTimes(3);
    });
  });

  describe('Feature 117: Input Capture', () => {
    it('should forward stdin to PTY process', () => {
      session = new CaleoSession('http://localhost:3001');
      session['ptyProcess'] = mockPty;

      // Simulate stdin data
      const stdinData = 'user input\n';
      process.stdin.emit('data', Buffer.from(stdinData));

      expect(mockPty.write).toHaveBeenCalledWith(stdinData);
    });
  });

  describe('Feature 118: Permission Prompt Detection', () => {
    it('should detect Claude permission prompts in output', () => {
      session = new CaleoSession('http://localhost:3001');
      session['sessionId'] = 'session-123';
      session['socket'] = mockSocket as Socket;
      session['createPermissionRequest'] = jest.fn();

      const permissionPrompt = 'Proceed with editing file.txt? [y/n]:';
      session['handlePTYData'](permissionPrompt);

      expect(session['createPermissionRequest']).toHaveBeenCalled();
    });

    it('should not detect false positives', () => {
      session = new CaleoSession('http://localhost:3001');
      session['createPermissionRequest'] = jest.fn();

      const normalOutput = 'Processing files...';
      session['handlePTYData'](normalOutput);

      expect(session['createPermissionRequest']).not.toHaveBeenCalled();
    });
  });

  describe('Feature 119: PTY Pause Mechanism', () => {
    it('should pause PTY when permission is requested', () => {
      session = new CaleoSession('http://localhost:3001');
      session['ptyProcess'] = mockPty;

      session['pausePTY']();

      expect(session['isPaused']).toBe(true);
    });

    it('should buffer input while paused', () => {
      session = new CaleoSession('http://localhost:3001');
      session['ptyProcess'] = mockPty;
      session['pausePTY']();

      const input = 'test input\n';
      process.stdin.emit('data', Buffer.from(input));

      // Should not write to PTY while paused
      expect(mockPty.write).not.toHaveBeenCalled();
    });

    it('should flush buffer when resumed', () => {
      session = new CaleoSession('http://localhost:3001');
      session['ptyProcess'] = mockPty;
      session['pausePTY']();

      // Buffer some input
      const input1 = 'input1\n';
      const input2 = 'input2\n';
      session['inputBuffer'].push(input1);
      session['inputBuffer'].push(input2);

      session['resumePTY']();

      expect(mockPty.write).toHaveBeenCalledWith(input1);
      expect(mockPty.write).toHaveBeenCalledWith(input2);
      expect(session['inputBuffer']).toHaveLength(0);
    });
  });

  describe('Feature 120: Permission Approval Forwarding', () => {
    it('should handle approval events from Socket.io', () => {
      session = new CaleoSession('http://localhost:3001');
      session['socket'] = mockSocket as Socket;
      session['ptyProcess'] = mockPty;
      session['isPaused'] = true;

      // Get the permission:approved handler
      const onCall = (mockSocket.on as jest.Mock).mock.calls.find(
        (call) => call[0] === 'permission:approved'
      );

      expect(onCall).toBeDefined();

      // Simulate approval
      const approvalHandler = onCall![1];
      approvalHandler({ action: 'y\n' });

      expect(mockPty.write).toHaveBeenCalledWith('y\n');
      expect(session['isPaused']).toBe(false);
    });
  });

  describe('Feature 121: Permission Rejection Forwarding', () => {
    it('should handle rejection events from Socket.io', () => {
      session = new CaleoSession('http://localhost:3001');
      session['socket'] = mockSocket as Socket;
      session['ptyProcess'] = mockPty;
      session['isPaused'] = true;

      // Get the permission:rejected handler
      const onCall = (mockSocket.on as jest.Mock).mock.calls.find(
        (call) => call[0] === 'permission:rejected'
      );

      expect(onCall).toBeDefined();

      // Simulate rejection
      const rejectionHandler = onCall![1];
      rejectionHandler({ action: 'n\n' });

      expect(mockPty.write).toHaveBeenCalledWith('n\n');
      expect(session['isPaused']).toBe(false);
    });
  });

  describe('Feature 122: Graceful Shutdown', () => {
    it('should stop PTY process on shutdown', async () => {
      session = new CaleoSession('http://localhost:3001');
      session['ptyProcess'] = mockPty;
      session['sessionId'] = 'session-123';

      await session.stop();

      expect(mockPty.kill).toHaveBeenCalled();
    });

    it('should disconnect Socket.io on shutdown', async () => {
      session = new CaleoSession('http://localhost:3001');
      session['socket'] = mockSocket as Socket;
      session['sessionId'] = 'session-123';

      await session.stop();

      expect(mockSocket.disconnect).toHaveBeenCalled();
    });

    it('should notify backend of session stop', async () => {
      session = new CaleoSession('http://localhost:3001');
      session['sessionId'] = 'session-123';
      session['authToken'] = 'token-123';

      await session.stop();

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/sessions/session-123/stop'),
        expect.objectContaining({
          method: 'POST',
        })
      );
    });
  });

  describe('Feature 123: Network Reconnection', () => {
    it('should setup reconnection handler on disconnect', () => {
      session = new CaleoSession('http://localhost:3001');
      session['setupReconnection']();

      const onCall = (mockSocket.on as jest.Mock).mock.calls.find(
        (call) => call[0] === 'disconnect'
      );

      expect(onCall).toBeDefined();
    });

    it('should attempt reconnection with exponential backoff', (done) => {
      session = new CaleoSession('http://localhost:3001');
      session['socket'] = mockSocket as Socket;
      session['attemptReconnect'] = jest.fn();

      // Simulate disconnect
      const onCall = (mockSocket.on as jest.Mock).mock.calls.find(
        (call) => call[0] === 'disconnect'
      );

      if (onCall) {
        const disconnectHandler = onCall[1];
        disconnectHandler('transport close');

        // Reconnection should be attempted
        setTimeout(() => {
          expect(session['reconnectAttempts']).toBeGreaterThan(0);
          done();
        }, 100);
      }
    });
  });

  describe('Feature 124: File Logging', () => {
    it('should initialize log file on start', async () => {
      const fs = require('fs');

      session = new CaleoSession('http://localhost:3001');
      await session['initializeLogging']();

      expect(fs.createWriteStream).toHaveBeenCalled();
      const callArg = (fs.createWriteStream as jest.Mock).mock.calls[0][0];
      expect(callArg).toContain('caleo-logs');
    });

    it('should write events to log file', () => {
      const fs = require('fs');
      const mockStream = {
        write: jest.fn(),
        end: jest.fn(),
      };
      (fs.createWriteStream as jest.Mock).mockReturnValue(mockStream);

      session = new CaleoSession('http://localhost:3001');
      session['logToFile']('Test log entry');

      expect(mockStream.write).toHaveBeenCalledWith(
        expect.stringContaining('Test log entry')
      );
    });
  });

  describe('Integration: Full Session Lifecycle', () => {
    it('should complete full session lifecycle', async () => {
      session = new CaleoSession('http://localhost:3001');

      // Start session
      await session.start();

      // Verify device registered
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/devices/register'),
        expect.any(Object)
      );

      // Verify session created
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/sessions'),
        expect.any(Object)
      );

      // Verify Socket.io connected
      expect(io).toHaveBeenCalledWith('http://localhost:3001', expect.any(Object));

      // Verify PTY spawned
      expect(pty.spawn).toHaveBeenCalled();

      // Stop session
      await session.stop();

      // Verify cleanup
      expect(mockPty.kill).toHaveBeenCalled();
      expect(mockSocket.disconnect).toHaveBeenCalled();
    });
  });
});
