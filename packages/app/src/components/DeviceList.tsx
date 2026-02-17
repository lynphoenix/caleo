import { useState, useEffect } from 'react';
import apiService from '../services/api';
import socketService from '../services/socket';
import { useDeviceStore } from '../stores/deviceStore';
import type { Device } from '../types';

interface DeviceCardProps {
  device: Device;
  onClick?: (device: Device) => void;
}

function DeviceCard({ device, onClick }: DeviceCardProps) {
  const statusColors = {
    online: 'bg-green-500',
    offline: 'bg-gray-500',
    idle: 'bg-yellow-500',
  };

  const platformIcons: Record<string, string> = {
    macos: '🍎',
    linux: '🐧',
    windows: '🪟',
    darwin: '🍎',
  };

  const typeIcons: Record<string, string> = {
    desktop: '🖥️',
    laptop: '💻',
    server: '🖧',
  };

  return (
    <div
      className="bg-white dark:bg-gray-800 rounded-lg p-4 hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors cursor-pointer border border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 focus-within:ring-2 focus-within:ring-primary-500 focus-within:ring-offset-2 focus-within:ring-offset-slate-50 dark:focus-within:ring-offset-gray-900"
      onClick={() => onClick?.(device)}
      data-device-id={device.id}
      tabIndex={0}
      role="button"
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick?.(device);
        }
      }}
    >
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="text-2xl">
            {typeIcons[device.type || ''] || platformIcons[device.platform.toLowerCase()] || '💻'}
          </span>
          <div>
            <h3 className="font-semibold text-lg text-gray-900 dark:text-white">
              {device.hostname}
            </h3>
            <p
              className="text-sm text-gray-600 dark:text-gray-400 capitalize"
              data-testid="device-platform"
            >
              {device.platform}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2" data-testid="device-status">
          <span className={`h-3 w-3 rounded-full ${statusColors[device.status]} animate-pulse`} />
          <span className="text-sm text-gray-700 dark:text-gray-300 capitalize">
            {device.status}
          </span>
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
        <div className="flex justify-between text-xs text-gray-600 dark:text-gray-400">
          <span>Last seen:</span>
          <span data-testid="device-last-seen">
            {new Date(device.lastSeenAt).toLocaleTimeString()}
          </span>
        </div>
        {device.type && (
          <div className="flex justify-between text-xs text-gray-600 dark:text-gray-400 mt-1">
            <span>Type:</span>
            <span className="capitalize">{device.type}</span>
          </div>
        )}
      </div>
    </div>
  );
}

interface DeviceListProps {
  onDeviceClick?: (device: Device) => void;
}

export default function DeviceList({ onDeviceClick }: DeviceListProps = {}) {
  // Local loading/error states
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Use Zustand store for data
  const devices = useDeviceStore((state) => state.devices);
  const setDevices = useDeviceStore((state) => state.setDevices);
  const updateDevice = useDeviceStore((state) => state.updateDevice);
  const addDevice = useDeviceStore((state) => state.addDevice);
  const currentDevice = useDeviceStore((state) => state.currentDevice);
  const setCurrentDevice = useDeviceStore((state) => state.setCurrentDevice);

  // Fetch devices on mount
  useEffect(() => {
    loadDevices();
  }, []);

  // Set up Socket.io for real-time updates
  useEffect(() => {
    // Connect to Socket.io
    socketService.connect();

    // Listen for new device registrations
    const handleDeviceRegistered = ({ device }: { device: Device }) => {
      console.log('New device registered:', device);
      // Check if device already exists
      const existingDevice = devices.find((d) => d.id === device.id);
      if (existingDevice) {
        updateDevice(device.id, device);
      } else {
        addDevice(device);
      }
    };

    // Listen for device status changes
    const handleDeviceStatus = ({ device }: { device: Device }) => {
      console.log('Device status changed:', device);
      updateDevice(device.id, device);
    };

    socketService.onDeviceRegistered(handleDeviceRegistered);
    socketService.onDeviceStatusChanged(handleDeviceStatus);

    // Cleanup on unmount
    return () => {
      socketService.off('device:registered', handleDeviceRegistered);
      socketService.off('device:status', handleDeviceStatus);
    };
  }, []);

  const loadDevices = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await apiService.getDevices();
      setDevices(response.devices);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load devices');
      console.error('Error loading devices:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeviceClick = (device: Device) => {
    setCurrentDevice(device);
    // Call the parent's onClick handler if provided
    if (onDeviceClick) {
      onDeviceClick(device);
    } else {
      // Fallback: just log
      console.log('Selected device:', device);
    }
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg p-8 text-center border border-gray-200 dark:border-gray-700">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 dark:border-white"></div>
        <p className="mt-4 text-gray-600 dark:text-gray-400">Loading devices...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 dark:bg-red-900/50 border border-red-300 dark:border-red-500 rounded-lg p-6">
        <p className="text-red-800 dark:text-red-200">❌ {error}</p>
        <button
          onClick={loadDevices}
          className="mt-4 px-4 py-2 bg-red-600 hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-600 text-white rounded transition-colors focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-gray-900"
        >
          Retry
        </button>
      </div>
    );
  }

  if (devices.length === 0) {
    return (
      <div
        className="bg-white dark:bg-gray-800 rounded-lg p-8 text-center border border-gray-200 dark:border-gray-700"
        data-testid="empty-state-no-devices"
      >
        <div className="text-6xl mb-4">💻</div>
        <p className="text-gray-700 dark:text-gray-400 text-lg mb-2 font-semibold">
          No devices registered yet
        </p>
        <p className="text-sm text-gray-600 dark:text-gray-500 mb-4">
          Install the CLI wrapper and register your first device to get started
        </p>
        <div className="bg-gray-100 dark:bg-gray-900 rounded p-4 text-left text-sm font-mono text-gray-700 dark:text-gray-400 max-w-md mx-auto border border-gray-200 dark:border-gray-800">
          <p className="text-gray-600 dark:text-gray-500 mb-2"># Install CLI wrapper:</p>
          <p className="text-gray-900 dark:text-gray-300">npm install -g caleo-cli</p>
          <p className="text-gray-600 dark:text-gray-500 mt-3 mb-2"># Register device:</p>
          <p className="text-gray-900 dark:text-gray-300">caleo register</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Devices</h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            {devices.length} {devices.length === 1 ? 'device' : 'devices'} registered
          </p>
        </div>
        <button
          onClick={loadDevices}
          className="px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-900 dark:text-white rounded transition-colors text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 focus:ring-offset-slate-50 dark:focus:ring-offset-gray-900"
        >
          🔄 Refresh
        </button>
      </div>

      <div
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
        data-testid="device-list"
      >
        {devices.map((device) => (
          <DeviceCard key={device.id} device={device} onClick={handleDeviceClick} />
        ))}
      </div>

      {currentDevice && (
        <div className="mt-6 bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
          <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">
            Selected Device
          </h3>
          <pre className="bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-gray-100 p-4 rounded text-sm overflow-x-auto">
            {JSON.stringify(currentDevice, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}
