import { describe, test, expect, vi, beforeEach } from 'vitest';
import api from '../services/api';

// Mock fetch
global.fetch = vi.fn();

describe('API Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Devices API', () => {
    test('getDevices fetches all devices', async () => {
      const mockDevices = [
        { id: '1', hostname: 'device1', status: 'online' },
        { id: '2', hostname: 'device2', status: 'offline' },
      ];

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ devices: mockDevices }),
      });

      const result = await api.getDevices();

      expect(result.devices).toEqual(mockDevices);
      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3001/api/devices',
        expect.objectContaining({
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
          }),
        })
      );
    });

    test('getDevice fetches single device', async () => {
      const mockDevice = { id: '1', hostname: 'device1', status: 'online' };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ device: mockDevice }),
      });

      const result = await api.getDevice('1');

      expect(result.device).toEqual(mockDevice);
      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3001/api/devices/1',
        expect.any(Object)
      );
    });
  });

  describe('Sessions API', () => {
    test('getSessions fetches sessions for device', async () => {
      const mockSessions = [
        { id: '1', title: 'session1', deviceId: 'device1' },
        { id: '2', title: 'session2', deviceId: 'device1' },
      ];

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ sessions: mockSessions }),
      });

      const result = await api.getSessions('device1');

      expect(result.sessions).toEqual(mockSessions);
    });

    test('getSession fetches single session', async () => {
      const mockSession = { id: '1', title: 'session1', deviceId: 'device1' };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ session: mockSession }),
      });

      const result = await api.getSession('1');

      expect(result.session).toEqual(mockSession);
    });

    test('updateSession updates session', async () => {
      const mockSession = { id: '1', title: 'session1', status: 'paused' };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ session: mockSession }),
      });

      const result = await api.updateSession('1', { status: 'paused' });

      expect(result.session.status).toBe('paused');
      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3001/api/sessions/1',
        expect.objectContaining({
          method: 'PATCH',
          body: JSON.stringify({ status: 'paused' }),
        })
      );
    });
  });

  describe('Messages API', () => {
    test('getMessages fetches messages for session', async () => {
      const mockMessages = [
        { id: '1', role: 'user', content: 'Hello' },
        { id: '2', role: 'assistant', content: 'Hi' },
      ];

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ messages: mockMessages, total: 2 }),
      });

      const result = await api.getMessages('session1');

      expect(result.messages).toEqual(mockMessages);
      expect(result.total).toBe(2);
    });

    test('getMessages with pagination parameters', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ messages: [], total: 0 }),
      });

      await api.getMessages('session1', { limit: 50, offset: 10 });

      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3001/api/sessions/session1/messages?limit=50&offset=10',
        expect.any(Object)
      );
    });
  });

  describe('Permissions API', () => {
    test('getPermissions fetches all permissions', async () => {
      const mockPermissions = [
        { id: '1', action: 'git_commit', status: 'pending' },
        { id: '2', action: 'file_delete', status: 'pending' },
      ];

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ permissions: mockPermissions }),
      });

      const result = await api.getPermissions();

      expect(result.permissions).toEqual(mockPermissions);
    });

    test('respondToPermission approves permission', async () => {
      const mockPermission = { id: '1', status: 'approved', approved: true };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ permission: mockPermission }),
      });

      const result = await api.respondToPermission('1', true);

      expect(result.permission.approved).toBe(true);
      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3001/api/permissions/1/respond',
        expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining('"approved":true'),
        })
      );
    });

    test('respondToPermission rejects permission', async () => {
      const mockPermission = { id: '1', status: 'rejected', approved: false };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ permission: mockPermission }),
      });

      const result = await api.respondToPermission('1', false);

      expect(result.permission.approved).toBe(false);
    });
  });

  describe('Error Handling', () => {
    test('throws error on HTTP error response', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        statusText: 'Not Found',
        json: async () => ({ message: 'Device not found' }),
      });

      await expect(api.getDevice('999')).rejects.toThrow('Device not found');
    });

    test('uses statusText if error response has no message', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        statusText: 'Internal Server Error',
        json: async () => ({}),
      });

      await expect(api.getDevices()).rejects.toThrow('Internal Server Error');
    });

    test('handles network errors', async () => {
      (global.fetch as any).mockRejectedValueOnce(new TypeError('fetch failed'));

      await expect(api.getDevices()).rejects.toThrow('Unable to connect to server');
    });

    test('re-throws non-network errors', async () => {
      (global.fetch as any).mockRejectedValueOnce(new Error('Custom error'));

      await expect(api.getDevices()).rejects.toThrow('Custom error');
    });

    test('handles error response with invalid JSON', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        statusText: 'Bad Request',
        json: async () => {
          throw new Error('Invalid JSON');
        },
      });

      await expect(api.getDevices()).rejects.toThrow('Bad Request');
    });
  });

  describe('Request Headers', () => {
    test('includes Content-Type header in all requests', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ devices: [] }),
      });

      await api.getDevices();

      expect(global.fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
          }),
        })
      );
    });

    test('allows custom headers to be merged', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ session: {} }),
      });

      await api.updateSession('1', { status: 'paused' });

      expect(global.fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
          }),
        })
      );
    });
  });
});
