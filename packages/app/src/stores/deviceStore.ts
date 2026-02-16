import { create } from 'zustand';
import type { Device } from '../types';

interface DeviceState {
  devices: Device[];
  currentDevice: Device | null;
  loading: boolean;
  error: string | null;
  setDevices: (devices: Device[]) => void;
  setCurrentDevice: (device: Device | null) => void;
  addDevice: (device: Device) => void;
  updateDevice: (id: string, updates: Partial<Device>) => void;
  removeDevice: (id: string) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useDeviceStore = create<DeviceState>((set) => ({
  devices: [],
  currentDevice: null,
  loading: false,
  error: null,

  setDevices: (devices) => set({ devices }),

  setCurrentDevice: (device) => set({ currentDevice: device }),

  addDevice: (device) =>
    set((state) => ({
      devices: [...state.devices, device],
    })),

  updateDevice: (id, updates) =>
    set((state) => ({
      devices: state.devices.map((d) => (d.id === id ? { ...d, ...updates } : d)),
      currentDevice:
        state.currentDevice?.id === id
          ? { ...state.currentDevice, ...updates }
          : state.currentDevice,
    })),

  removeDevice: (id) =>
    set((state) => ({
      devices: state.devices.filter((d) => d.id !== id),
      currentDevice: state.currentDevice?.id === id ? null : state.currentDevice,
    })),

  setLoading: (loading) => set({ loading }),

  setError: (error) => set({ error }),
}));
