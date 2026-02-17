import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import DeviceList from '../components/DeviceList';
import { useDeviceStore } from '../stores/deviceStore';
import apiService from '../services/api';
import socketService from '../services/socket';
import type { Device } from '../types';

// Mock dependencies
vi.mock('../services/api');
vi.mock('../services/socket');

const mockDevices: Device[] = [
  {
    id: 'device-1',
    hostname: 'MacBook Pro',
    platform: 'darwin',
    type: 'laptop',
    status: 'online',
    lastSeenAt: new Date('2024-01-01T12:00:00Z').toISOString(),
    registeredAt: new Date('2024-01-01T10:00:00Z').toISOString(),
  },
  {
    id: 'device-2',
    hostname: 'Ubuntu Server',
    platform: 'linux',
    type: 'server',
    status: 'offline',
    lastSeenAt: new Date('2024-01-01T11:00:00Z').toISOString(),
    registeredAt: new Date('2024-01-01T09:00:00Z').toISOString(),
  },
  {
    id: 'device-3',
    hostname: 'Windows Desktop',
    platform: 'windows',
    type: 'desktop',
    status: 'idle',
    lastSeenAt: new Date('2024-01-01T12:30:00Z').toISOString(),
    registeredAt: new Date('2024-01-01T08:00:00Z').toISOString(),
  },
];

const renderWithRouter = (component: React.ReactElement) => {
  return render(<BrowserRouter>{component}</BrowserRouter>);
};

describe('DeviceList', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset store state
    useDeviceStore.setState({
      devices: [],
      currentDevice: null,
      sessions: [],
      currentSession: null,
    });

    // Mock socket service methods
    (socketService.connect as any) = vi.fn();
    (socketService.onDeviceRegistered as any) = vi.fn();
    (socketService.onDeviceStatusChanged as any) = vi.fn();
    (socketService.off as any) = vi.fn();

    // Mock API service
    (apiService.getDevices as any) = vi.fn().mockResolvedValue({
      devices: mockDevices,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Loading State', () => {
    it('should show loading spinner initially', () => {
      (apiService.getDevices as any) = vi.fn(
        () =>
          new Promise((resolve) => {
            setTimeout(() => resolve({ devices: mockDevices }), 100);
          })
      );

      renderWithRouter(<DeviceList />);

      expect(screen.getByText(/Loading devices/i)).toBeInTheDocument();
      // Check for the spinner element directly
      const spinnerElement = document.querySelector('.animate-spin');
      expect(spinnerElement).toBeInTheDocument();
    });

    it('should hide loading state after data loads', async () => {
      renderWithRouter(<DeviceList />);

      await waitFor(() => {
        expect(screen.queryByText(/Loading devices/i)).not.toBeInTheDocument();
      });
    });
  });

  describe('Error State', () => {
    it('should show error message when API fails', async () => {
      const errorMessage = 'Failed to fetch devices';
      (apiService.getDevices as any) = vi.fn().mockRejectedValue(new Error(errorMessage));

      renderWithRouter(<DeviceList />);

      await waitFor(() => {
        expect(screen.getByText(new RegExp(errorMessage, 'i'))).toBeInTheDocument();
      });
    });

    it('should show retry button on error', async () => {
      (apiService.getDevices as any) = vi.fn().mockRejectedValue(new Error('Network error'));

      renderWithRouter(<DeviceList />);

      await waitFor(() => {
        const retryButton = screen.getByRole('button', { name: /Retry/i });
        expect(retryButton).toBeInTheDocument();
      });
    });

    it('should reload devices when retry button is clicked', async () => {
      (apiService.getDevices as any) = vi
        .fn()
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce({ devices: mockDevices });

      renderWithRouter(<DeviceList />);

      await waitFor(() => {
        expect(screen.getByText(/Network error/i)).toBeInTheDocument();
      });

      const retryButton = screen.getByRole('button', { name: /Retry/i });
      fireEvent.click(retryButton);

      await waitFor(() => {
        expect(screen.queryByText(/Network error/i)).not.toBeInTheDocument();
        expect(screen.getByText('MacBook Pro')).toBeInTheDocument();
      });
    });
  });

  describe('Empty State', () => {
    it('should show empty state when no devices exist', async () => {
      (apiService.getDevices as any) = vi.fn().mockResolvedValue({ devices: [] });

      renderWithRouter(<DeviceList />);

      await waitFor(() => {
        expect(screen.getByTestId('empty-state-no-devices')).toBeInTheDocument();
        expect(screen.getByText(/No devices registered yet/i)).toBeInTheDocument();
      });
    });

    it('should show CLI installation instructions in empty state', async () => {
      (apiService.getDevices as any) = vi.fn().mockResolvedValue({ devices: [] });

      renderWithRouter(<DeviceList />);

      await waitFor(() => {
        expect(screen.getByText(/npm install -g caleo-cli/i)).toBeInTheDocument();
        expect(screen.getByText(/caleo register/i)).toBeInTheDocument();
      });
    });
  });

  describe('Device List Rendering', () => {
    it('should render list of devices', async () => {
      renderWithRouter(<DeviceList />);

      await waitFor(() => {
        expect(screen.getByText('MacBook Pro')).toBeInTheDocument();
        expect(screen.getByText('Ubuntu Server')).toBeInTheDocument();
        expect(screen.getByText('Windows Desktop')).toBeInTheDocument();
      });
    });

    it('should display device count in header', async () => {
      renderWithRouter(<DeviceList />);

      await waitFor(() => {
        expect(screen.getByText('3 devices registered')).toBeInTheDocument();
      });
    });

    it('should show singular device count for single device', async () => {
      (apiService.getDevices as any) = vi.fn().mockResolvedValue({
        devices: [mockDevices[0]],
      });

      renderWithRouter(<DeviceList />);

      await waitFor(() => {
        expect(screen.getByText('1 device registered')).toBeInTheDocument();
      });
    });

    it('should render refresh button', async () => {
      renderWithRouter(<DeviceList />);

      await waitFor(() => {
        const refreshButton = screen.getByRole('button', { name: /Refresh/i });
        expect(refreshButton).toBeInTheDocument();
      });
    });
  });

  describe('Device Card Rendering', () => {
    it('should display device hostname', async () => {
      renderWithRouter(<DeviceList />);

      await waitFor(() => {
        expect(screen.getByText('MacBook Pro')).toBeInTheDocument();
      });
    });

    it('should display device platform', async () => {
      renderWithRouter(<DeviceList />);

      await waitFor(() => {
        const platformElements = screen.getAllByTestId('device-platform');
        expect(platformElements[0]).toHaveTextContent('darwin');
      });
    });

    it('should display device status', async () => {
      renderWithRouter(<DeviceList />);

      await waitFor(() => {
        const statusElements = screen.getAllByTestId('device-status');
        expect(statusElements[0]).toHaveTextContent('online');
        expect(statusElements[1]).toHaveTextContent('offline');
        expect(statusElements[2]).toHaveTextContent('idle');
      });
    });

    it('should display device last seen time', async () => {
      renderWithRouter(<DeviceList />);

      await waitFor(() => {
        const lastSeenElements = screen.getAllByTestId('device-last-seen');
        expect(lastSeenElements.length).toBeGreaterThan(0);
        // Each should have some time text
        lastSeenElements.forEach((el) => {
          expect(el.textContent).toBeTruthy();
        });
      });
    });

    it('should display device type when available', async () => {
      renderWithRouter(<DeviceList />);

      await waitFor(() => {
        expect(screen.getByText('laptop')).toBeInTheDocument();
        expect(screen.getByText('server')).toBeInTheDocument();
        expect(screen.getByText('desktop')).toBeInTheDocument();
      });
    });
  });

  describe('Device Click Handling', () => {
    it('should call onDeviceClick when device card is clicked', async () => {
      const onDeviceClick = vi.fn();
      renderWithRouter(<DeviceList onDeviceClick={onDeviceClick} />);

      await waitFor(() => {
        expect(screen.getByText('MacBook Pro')).toBeInTheDocument();
      });

      const deviceCard = screen.getByText('MacBook Pro').closest('[data-device-id]');
      fireEvent.click(deviceCard!);

      expect(onDeviceClick).toHaveBeenCalledWith(mockDevices[0]);
    });

    it('should update currentDevice in store when clicked', async () => {
      renderWithRouter(<DeviceList />);

      await waitFor(() => {
        expect(screen.getByText('MacBook Pro')).toBeInTheDocument();
      });

      const deviceCard = screen.getByText('MacBook Pro').closest('[data-device-id]');
      fireEvent.click(deviceCard!);

      const currentDevice = useDeviceStore.getState().currentDevice;
      expect(currentDevice).toEqual(mockDevices[0]);
    });

    it('should handle keyboard Enter key for accessibility', async () => {
      const onDeviceClick = vi.fn();
      renderWithRouter(<DeviceList onDeviceClick={onDeviceClick} />);

      await waitFor(() => {
        expect(screen.getByText('MacBook Pro')).toBeInTheDocument();
      });

      const deviceCard = screen.getByText('MacBook Pro').closest('[role="button"]');
      fireEvent.keyDown(deviceCard!, { key: 'Enter' });

      expect(onDeviceClick).toHaveBeenCalledWith(mockDevices[0]);
    });

    it('should handle keyboard Space key for accessibility', async () => {
      const onDeviceClick = vi.fn();
      renderWithRouter(<DeviceList onDeviceClick={onDeviceClick} />);

      await waitFor(() => {
        expect(screen.getByText('MacBook Pro')).toBeInTheDocument();
      });

      const deviceCard = screen.getByText('MacBook Pro').closest('[role="button"]');
      fireEvent.keyDown(deviceCard!, { key: ' ' });

      expect(onDeviceClick).toHaveBeenCalledWith(mockDevices[0]);
    });

    it('should show selected device details when device is clicked', async () => {
      renderWithRouter(<DeviceList />);

      await waitFor(() => {
        expect(screen.getByText('MacBook Pro')).toBeInTheDocument();
      });

      const deviceCard = screen.getByText('MacBook Pro').closest('[data-device-id]');
      fireEvent.click(deviceCard!);

      await waitFor(() => {
        expect(screen.getByText('Selected Device')).toBeInTheDocument();
      });
    });
  });

  describe('Refresh Functionality', () => {
    it('should reload devices when refresh button is clicked', async () => {
      renderWithRouter(<DeviceList />);

      await waitFor(() => {
        expect(screen.getByText('MacBook Pro')).toBeInTheDocument();
      });

      expect(apiService.getDevices).toHaveBeenCalledTimes(1);

      const refreshButton = screen.getByRole('button', { name: /Refresh/i });
      fireEvent.click(refreshButton);

      await waitFor(() => {
        expect(apiService.getDevices).toHaveBeenCalledTimes(2);
      });
    });
  });

  describe('Socket.io Integration', () => {
    it('should connect to socket service on mount', async () => {
      renderWithRouter(<DeviceList />);

      await waitFor(() => {
        expect(socketService.connect).toHaveBeenCalled();
      });
    });

    it('should set up device registered event listener', async () => {
      renderWithRouter(<DeviceList />);

      await waitFor(() => {
        expect(socketService.onDeviceRegistered).toHaveBeenCalled();
      });
    });

    it('should set up device status changed event listener', async () => {
      renderWithRouter(<DeviceList />);

      await waitFor(() => {
        expect(socketService.onDeviceStatusChanged).toHaveBeenCalled();
      });
    });

    it('should cleanup socket listeners on unmount', async () => {
      const { unmount } = renderWithRouter(<DeviceList />);

      await waitFor(() => {
        expect(socketService.connect).toHaveBeenCalled();
      });

      unmount();

      expect(socketService.off).toHaveBeenCalledTimes(2);
    });
  });

  describe('Real-time Updates', () => {
    it('should add new device when device:registered event is received', async () => {
      let deviceRegisteredCallback: any;
      (socketService.onDeviceRegistered as any) = vi.fn((callback) => {
        deviceRegisteredCallback = callback;
      });

      renderWithRouter(<DeviceList />);

      await waitFor(() => {
        expect(screen.getByText('MacBook Pro')).toBeInTheDocument();
      });

      const newDevice: Device = {
        id: 'device-4',
        hostname: 'New Device',
        platform: 'linux',
        type: 'laptop',
        status: 'online',
        lastSeenAt: new Date().toISOString(),
        registeredAt: new Date().toISOString(),
      };

      // Simulate device registered event
      deviceRegisteredCallback({ device: newDevice });

      await waitFor(() => {
        expect(screen.getByText('New Device')).toBeInTheDocument();
      });
    });

    it('should register device registered event listener', async () => {
      let deviceRegisteredCallback: any;
      (socketService.onDeviceRegistered as any) = vi.fn((callback) => {
        deviceRegisteredCallback = callback;
      });

      renderWithRouter(<DeviceList />);

      // Wait for component to mount and register listeners
      await waitFor(() => {
        expect(socketService.onDeviceRegistered).toHaveBeenCalled();
      });

      // Verify callback was set
      expect(deviceRegisteredCallback).toBeDefined();

      // Manually add new device to store to simulate what the callback would do
      const newDevice: Device = {
        id: 'device-4',
        hostname: 'Test Device',
        platform: 'linux',
        type: 'laptop',
        status: 'online',
        lastSeenAt: new Date().toISOString(),
        registeredAt: new Date().toISOString(),
      };

      // Add device directly to store
      useDeviceStore.getState().addDevice(newDevice);

      // Verify device appears
      await waitFor(() => {
        expect(screen.getByText('Test Device')).toBeInTheDocument();
      });
    });

    it('should register device status changed event listener', async () => {
      let statusChangedCallback: any;
      (socketService.onDeviceStatusChanged as any) = vi.fn((callback) => {
        statusChangedCallback = callback;
      });

      renderWithRouter(<DeviceList />);

      // Wait for component to mount and register listeners
      await waitFor(() => {
        expect(socketService.onDeviceStatusChanged).toHaveBeenCalled();
      });

      // Verify callback was set
      expect(statusChangedCallback).toBeDefined();

      // Manually update device status in store to simulate what the callback would do
      const updatedDevice: Device = {
        ...mockDevices[0],
        status: 'offline',
      };

      // Update device directly in store
      useDeviceStore.getState().updateDevice(mockDevices[0].id, updatedDevice);

      // Verify device status is updated in UI
      await waitFor(() => {
        const devices = useDeviceStore.getState().devices;
        const device = devices.find((d) => d.id === mockDevices[0].id);
        expect(device?.status).toBe('offline');
      });
    });
  });

  describe('Accessibility', () => {
    it('should have keyboard focusable device cards', async () => {
      renderWithRouter(<DeviceList />);

      await waitFor(() => {
        expect(screen.getByText('MacBook Pro')).toBeInTheDocument();
      });

      // Find device cards specifically (not including refresh button)
      const deviceCards = screen.getAllByRole('button').filter((btn) => {
        return btn.hasAttribute('data-device-id');
      });

      expect(deviceCards.length).toBeGreaterThan(0);
      deviceCards.forEach((card) => {
        // tabIndex="0" should be present for keyboard navigation
        expect(card.getAttribute('tabIndex')).toBe('0');
      });
    });

    it('should have proper ARIA roles for device cards', async () => {
      renderWithRouter(<DeviceList />);

      await waitFor(() => {
        expect(screen.getByText('MacBook Pro')).toBeInTheDocument();
      });

      const deviceCard = screen.getByText('MacBook Pro').closest('[role="button"]');
      expect(deviceCard).toBeInTheDocument();
    });
  });
});
