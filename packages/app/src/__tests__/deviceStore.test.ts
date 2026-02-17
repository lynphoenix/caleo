import { describe, it, expect, beforeEach } from 'vitest';
import { useDeviceStore } from '../stores/deviceStore';
import type { Device } from '../types';

describe('deviceStore', () => {
  beforeEach(() => {
    // Reset store to initial state before each test
    useDeviceStore.setState({
      devices: [],
      currentDevice: null,
      loading: false,
      error: null,
    });
  });

  describe('initial state', () => {
    it('should have empty devices array', () => {
      const state = useDeviceStore.getState();
      expect(state.devices).toEqual([]);
    });

    it('should have null currentDevice', () => {
      const state = useDeviceStore.getState();
      expect(state.currentDevice).toBeNull();
    });

    it('should have loading false', () => {
      const state = useDeviceStore.getState();
      expect(state.loading).toBe(false);
    });

    it('should have null error', () => {
      const state = useDeviceStore.getState();
      expect(state.error).toBeNull();
    });
  });

  describe('setDevices', () => {
    it('should set devices array', () => {
      const mockDevices: Device[] = [
        {
          id: 'device-1',
          name: 'MacBook Pro',
          hostname: 'macbook-pro.local',
          platform: 'darwin',
          type: 'desktop',
          status: 'online',
          lastSeen: new Date().toISOString(),
          userId: 'user-1',
          createdAt: new Date().toISOString(),
        },
        {
          id: 'device-2',
          name: 'iPhone',
          hostname: 'iphone.local',
          platform: 'ios',
          type: 'mobile',
          status: 'offline',
          lastSeen: new Date().toISOString(),
          userId: 'user-1',
          createdAt: new Date().toISOString(),
        },
      ];

      useDeviceStore.getState().setDevices(mockDevices);

      const state = useDeviceStore.getState();
      expect(state.devices).toEqual(mockDevices);
      expect(state.devices).toHaveLength(2);
    });

    it('should replace existing devices', () => {
      const initialDevices: Device[] = [
        {
          id: 'device-1',
          name: 'Device 1',
          hostname: 'device1.local',
          platform: 'darwin',
          type: 'desktop',
          status: 'online',
          lastSeen: new Date().toISOString(),
          userId: 'user-1',
          createdAt: new Date().toISOString(),
        },
      ];

      const newDevices: Device[] = [
        {
          id: 'device-2',
          name: 'Device 2',
          hostname: 'device2.local',
          platform: 'linux',
          type: 'desktop',
          status: 'online',
          lastSeen: new Date().toISOString(),
          userId: 'user-1',
          createdAt: new Date().toISOString(),
        },
      ];

      useDeviceStore.getState().setDevices(initialDevices);
      useDeviceStore.getState().setDevices(newDevices);

      const state = useDeviceStore.getState();
      expect(state.devices).toEqual(newDevices);
      expect(state.devices).toHaveLength(1);
    });
  });

  describe('setCurrentDevice', () => {
    it('should set current device', () => {
      const mockDevice: Device = {
        id: 'device-1',
        name: 'MacBook Pro',
        hostname: 'macbook-pro.local',
        platform: 'darwin',
        type: 'desktop',
        status: 'online',
        lastSeen: new Date().toISOString(),
        userId: 'user-1',
        createdAt: new Date().toISOString(),
      };

      useDeviceStore.getState().setCurrentDevice(mockDevice);

      const state = useDeviceStore.getState();
      expect(state.currentDevice).toEqual(mockDevice);
    });

    it('should set current device to null', () => {
      const mockDevice: Device = {
        id: 'device-1',
        name: 'MacBook Pro',
        hostname: 'macbook-pro.local',
        platform: 'darwin',
        type: 'desktop',
        status: 'online',
        lastSeen: new Date().toISOString(),
        userId: 'user-1',
        createdAt: new Date().toISOString(),
      };

      useDeviceStore.getState().setCurrentDevice(mockDevice);
      useDeviceStore.getState().setCurrentDevice(null);

      const state = useDeviceStore.getState();
      expect(state.currentDevice).toBeNull();
    });
  });

  describe('addDevice', () => {
    it('should add a device to empty array', () => {
      const mockDevice: Device = {
        id: 'device-1',
        name: 'MacBook Pro',
        hostname: 'macbook-pro.local',
        platform: 'darwin',
        type: 'desktop',
        status: 'online',
        lastSeen: new Date().toISOString(),
        userId: 'user-1',
        createdAt: new Date().toISOString(),
      };

      useDeviceStore.getState().addDevice(mockDevice);

      const state = useDeviceStore.getState();
      expect(state.devices).toHaveLength(1);
      expect(state.devices[0]).toEqual(mockDevice);
    });

    it('should add multiple devices', () => {
      const device1: Device = {
        id: 'device-1',
        name: 'Device 1',
        hostname: 'device1.local',
        platform: 'darwin',
        type: 'desktop',
        status: 'online',
        lastSeen: new Date().toISOString(),
        userId: 'user-1',
        createdAt: new Date().toISOString(),
      };

      const device2: Device = {
        id: 'device-2',
        name: 'Device 2',
        hostname: 'device2.local',
        platform: 'linux',
        type: 'desktop',
        status: 'online',
        lastSeen: new Date().toISOString(),
        userId: 'user-1',
        createdAt: new Date().toISOString(),
      };

      useDeviceStore.getState().addDevice(device1);
      useDeviceStore.getState().addDevice(device2);

      const state = useDeviceStore.getState();
      expect(state.devices).toHaveLength(2);
      expect(state.devices).toEqual([device1, device2]);
    });

    it('should maintain immutability when adding device', () => {
      const device1: Device = {
        id: 'device-1',
        name: 'Device 1',
        hostname: 'device1.local',
        platform: 'darwin',
        type: 'desktop',
        status: 'online',
        lastSeen: new Date().toISOString(),
        userId: 'user-1',
        createdAt: new Date().toISOString(),
      };

      useDeviceStore.getState().addDevice(device1);
      const devicesBeforeAdd = useDeviceStore.getState().devices;

      const device2: Device = {
        id: 'device-2',
        name: 'Device 2',
        hostname: 'device2.local',
        platform: 'linux',
        type: 'desktop',
        status: 'online',
        lastSeen: new Date().toISOString(),
        userId: 'user-1',
        createdAt: new Date().toISOString(),
      };

      useDeviceStore.getState().addDevice(device2);
      const devicesAfterAdd = useDeviceStore.getState().devices;

      expect(devicesBeforeAdd).not.toBe(devicesAfterAdd);
      expect(devicesBeforeAdd).toHaveLength(1);
      expect(devicesAfterAdd).toHaveLength(2);
    });
  });

  describe('updateDevice', () => {
    it('should update device by id', () => {
      const mockDevice: Device = {
        id: 'device-1',
        name: 'MacBook Pro',
        hostname: 'macbook-pro.local',
        platform: 'darwin',
        type: 'desktop',
        status: 'online',
        lastSeen: new Date().toISOString(),
        userId: 'user-1',
        createdAt: new Date().toISOString(),
      };

      useDeviceStore.getState().addDevice(mockDevice);
      useDeviceStore
        .getState()
        .updateDevice('device-1', { status: 'offline', name: 'Updated MacBook' });

      const state = useDeviceStore.getState();
      expect(state.devices[0].status).toBe('offline');
      expect(state.devices[0].name).toBe('Updated MacBook');
      expect(state.devices[0].id).toBe('device-1');
      expect(state.devices[0].hostname).toBe('macbook-pro.local');
    });

    it('should update currentDevice if it matches the id', () => {
      const mockDevice: Device = {
        id: 'device-1',
        name: 'MacBook Pro',
        hostname: 'macbook-pro.local',
        platform: 'darwin',
        type: 'desktop',
        status: 'online',
        lastSeen: new Date().toISOString(),
        userId: 'user-1',
        createdAt: new Date().toISOString(),
      };

      useDeviceStore.getState().addDevice(mockDevice);
      useDeviceStore.getState().setCurrentDevice(mockDevice);
      useDeviceStore.getState().updateDevice('device-1', { status: 'offline' });

      const state = useDeviceStore.getState();
      expect(state.currentDevice?.status).toBe('offline');
    });

    it('should not update currentDevice if id does not match', () => {
      const device1: Device = {
        id: 'device-1',
        name: 'Device 1',
        hostname: 'device1.local',
        platform: 'darwin',
        type: 'desktop',
        status: 'online',
        lastSeen: new Date().toISOString(),
        userId: 'user-1',
        createdAt: new Date().toISOString(),
      };

      const device2: Device = {
        id: 'device-2',
        name: 'Device 2',
        hostname: 'device2.local',
        platform: 'linux',
        type: 'desktop',
        status: 'online',
        lastSeen: new Date().toISOString(),
        userId: 'user-1',
        createdAt: new Date().toISOString(),
      };

      useDeviceStore.getState().addDevice(device1);
      useDeviceStore.getState().addDevice(device2);
      useDeviceStore.getState().setCurrentDevice(device1);
      useDeviceStore.getState().updateDevice('device-2', { status: 'offline' });

      const state = useDeviceStore.getState();
      expect(state.currentDevice?.id).toBe('device-1');
      expect(state.currentDevice?.status).toBe('online');
    });

    it('should not modify other devices when updating one', () => {
      const device1: Device = {
        id: 'device-1',
        name: 'Device 1',
        hostname: 'device1.local',
        platform: 'darwin',
        type: 'desktop',
        status: 'online',
        lastSeen: new Date().toISOString(),
        userId: 'user-1',
        createdAt: new Date().toISOString(),
      };

      const device2: Device = {
        id: 'device-2',
        name: 'Device 2',
        hostname: 'device2.local',
        platform: 'linux',
        type: 'desktop',
        status: 'online',
        lastSeen: new Date().toISOString(),
        userId: 'user-1',
        createdAt: new Date().toISOString(),
      };

      useDeviceStore.getState().addDevice(device1);
      useDeviceStore.getState().addDevice(device2);
      useDeviceStore.getState().updateDevice('device-1', { status: 'offline' });

      const state = useDeviceStore.getState();
      expect(state.devices[0].status).toBe('offline');
      expect(state.devices[1].status).toBe('online');
    });
  });

  describe('removeDevice', () => {
    it('should remove device by id', () => {
      const mockDevice: Device = {
        id: 'device-1',
        name: 'MacBook Pro',
        hostname: 'macbook-pro.local',
        platform: 'darwin',
        type: 'desktop',
        status: 'online',
        lastSeen: new Date().toISOString(),
        userId: 'user-1',
        createdAt: new Date().toISOString(),
      };

      useDeviceStore.getState().addDevice(mockDevice);
      useDeviceStore.getState().removeDevice('device-1');

      const state = useDeviceStore.getState();
      expect(state.devices).toHaveLength(0);
    });

    it('should remove correct device from multiple devices', () => {
      const device1: Device = {
        id: 'device-1',
        name: 'Device 1',
        hostname: 'device1.local',
        platform: 'darwin',
        type: 'desktop',
        status: 'online',
        lastSeen: new Date().toISOString(),
        userId: 'user-1',
        createdAt: new Date().toISOString(),
      };

      const device2: Device = {
        id: 'device-2',
        name: 'Device 2',
        hostname: 'device2.local',
        platform: 'linux',
        type: 'desktop',
        status: 'online',
        lastSeen: new Date().toISOString(),
        userId: 'user-1',
        createdAt: new Date().toISOString(),
      };

      useDeviceStore.getState().addDevice(device1);
      useDeviceStore.getState().addDevice(device2);
      useDeviceStore.getState().removeDevice('device-1');

      const state = useDeviceStore.getState();
      expect(state.devices).toHaveLength(1);
      expect(state.devices[0].id).toBe('device-2');
    });

    it('should clear currentDevice if removed device matches', () => {
      const mockDevice: Device = {
        id: 'device-1',
        name: 'MacBook Pro',
        hostname: 'macbook-pro.local',
        platform: 'darwin',
        type: 'desktop',
        status: 'online',
        lastSeen: new Date().toISOString(),
        userId: 'user-1',
        createdAt: new Date().toISOString(),
      };

      useDeviceStore.getState().addDevice(mockDevice);
      useDeviceStore.getState().setCurrentDevice(mockDevice);
      useDeviceStore.getState().removeDevice('device-1');

      const state = useDeviceStore.getState();
      expect(state.currentDevice).toBeNull();
    });

    it('should not clear currentDevice if removed device does not match', () => {
      const device1: Device = {
        id: 'device-1',
        name: 'Device 1',
        hostname: 'device1.local',
        platform: 'darwin',
        type: 'desktop',
        status: 'online',
        lastSeen: new Date().toISOString(),
        userId: 'user-1',
        createdAt: new Date().toISOString(),
      };

      const device2: Device = {
        id: 'device-2',
        name: 'Device 2',
        hostname: 'device2.local',
        platform: 'linux',
        type: 'desktop',
        status: 'online',
        lastSeen: new Date().toISOString(),
        userId: 'user-1',
        createdAt: new Date().toISOString(),
      };

      useDeviceStore.getState().addDevice(device1);
      useDeviceStore.getState().addDevice(device2);
      useDeviceStore.getState().setCurrentDevice(device1);
      useDeviceStore.getState().removeDevice('device-2');

      const state = useDeviceStore.getState();
      expect(state.currentDevice).toEqual(device1);
    });
  });

  describe('setLoading', () => {
    it('should set loading to true', () => {
      useDeviceStore.getState().setLoading(true);

      const state = useDeviceStore.getState();
      expect(state.loading).toBe(true);
    });

    it('should set loading to false', () => {
      useDeviceStore.getState().setLoading(true);
      useDeviceStore.getState().setLoading(false);

      const state = useDeviceStore.getState();
      expect(state.loading).toBe(false);
    });
  });

  describe('setError', () => {
    it('should set error message', () => {
      useDeviceStore.getState().setError('Something went wrong');

      const state = useDeviceStore.getState();
      expect(state.error).toBe('Something went wrong');
    });

    it('should clear error by setting to null', () => {
      useDeviceStore.getState().setError('Error occurred');
      useDeviceStore.getState().setError(null);

      const state = useDeviceStore.getState();
      expect(state.error).toBeNull();
    });
  });
});
