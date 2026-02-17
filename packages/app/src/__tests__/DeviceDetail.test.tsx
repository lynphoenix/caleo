import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { BrowserRouter, useNavigate, useParams } from 'react-router-dom';
import DeviceDetail from '../components/DeviceDetail';
import { useDeviceStore } from '../stores/deviceStore';
import { useSessionStore } from '../stores/sessionStore';
import apiService from '../services/api';
import socketService from '../services/socket';
import type { Device, Session } from '../types';

// Mock dependencies
vi.mock('../services/api');
vi.mock('../services/socket');
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useParams: vi.fn(),
    useNavigate: vi.fn(),
  };
});

const mockDevice: Device = {
  id: 'device-1',
  hostname: 'MacBook Pro',
  platform: 'darwin',
  type: 'laptop',
  status: 'online',
  lastSeenAt: new Date('2024-01-01T12:00:00Z').toISOString(),
  registeredAt: new Date('2024-01-01T10:00:00Z').toISOString(),
};

const mockSessions: Session[] = [
  {
    id: 'session-1',
    deviceId: 'device-1',
    title: 'Working on Feature A',
    workingDirectory: '/home/user/project-a',
    status: 'active',
    createdAt: new Date('2024-01-01T10:00:00Z').toISOString(),
    updatedAt: new Date('2024-01-01T12:00:00Z').toISOString(),
  },
  {
    id: 'session-2',
    deviceId: 'device-1',
    title: 'Debugging Issue B',
    workingDirectory: '/home/user/project-b',
    status: 'paused',
    createdAt: new Date('2024-01-01T09:00:00Z').toISOString(),
    updatedAt: new Date('2024-01-01T11:30:00Z').toISOString(),
  },
  {
    id: 'session-3',
    deviceId: 'device-1',
    title: '',
    workingDirectory: '/home/user/project-c',
    status: 'stopped',
    createdAt: new Date('2024-01-01T08:00:00Z').toISOString(),
    updatedAt: new Date('2024-01-01T10:30:00Z').toISOString(),
  },
];

const renderWithRouter = (component: React.ReactElement) => {
  return render(<BrowserRouter>{component}</BrowserRouter>);
};

describe('DeviceDetail', () => {
  let mockNavigate: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();

    // Setup navigate mock
    mockNavigate = vi.fn();
    vi.mocked(useNavigate).mockReturnValue(mockNavigate);
    vi.mocked(useParams).mockReturnValue({ deviceId: 'device-1' });

    // Reset store state
    useDeviceStore.setState({
      devices: [],
      currentDevice: null,
    });
    useSessionStore.setState({
      sessions: [],
    });

    // Mock socket service methods
    (socketService.connect as any) = vi.fn();
    (socketService.onSessionCreated as any) = vi.fn();
    (socketService.onSessionStatusChanged as any) = vi.fn();
    (socketService.off as any) = vi.fn();

    // Mock API service
    (apiService.getDevice as any) = vi.fn().mockResolvedValue({
      device: mockDevice,
    });
    (apiService.getSessions as any) = vi.fn().mockResolvedValue({
      sessions: mockSessions,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Loading State', () => {
    it('should show loading spinner initially', () => {
      (apiService.getDevice as any) = vi.fn(
        () =>
          new Promise((resolve) => {
            setTimeout(() => resolve({ device: mockDevice }), 100);
          })
      );
      (apiService.getSessions as any) = vi.fn(
        () =>
          new Promise((resolve) => {
            setTimeout(() => resolve({ sessions: mockSessions }), 100);
          })
      );

      renderWithRouter(<DeviceDetail />);

      expect(screen.getByText(/Loading device details/i)).toBeInTheDocument();
      const spinnerElement = document.querySelector('.animate-spin');
      expect(spinnerElement).toBeInTheDocument();
    });

    it('should hide loading state after data loads', async () => {
      renderWithRouter(<DeviceDetail />);

      await waitFor(() => {
        expect(screen.queryByText(/Loading device details/i)).not.toBeInTheDocument();
      });
    });
  });

  describe('Error Handling', () => {
    it('should display error message when device fetch fails', async () => {
      const errorMessage = 'Failed to fetch device';
      (apiService.getDevice as any) = vi.fn().mockRejectedValue(new Error(errorMessage));

      renderWithRouter(<DeviceDetail />);

      await waitFor(() => {
        expect(screen.getByText(new RegExp(errorMessage, 'i'))).toBeInTheDocument();
      });
    });

    it('should show retry button on error', async () => {
      (apiService.getDevice as any) = vi.fn().mockRejectedValue(new Error('Network error'));

      renderWithRouter(<DeviceDetail />);

      await waitFor(() => {
        const retryButton = screen.getByText(/Retry/i);
        expect(retryButton).toBeInTheDocument();
      });
    });

    it('should retry loading when retry button is clicked', async () => {
      (apiService.getDevice as any) = vi
        .fn()
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce({ device: mockDevice });
      (apiService.getSessions as any) = vi.fn().mockResolvedValue({ sessions: mockSessions });

      renderWithRouter(<DeviceDetail />);

      await waitFor(() => {
        expect(screen.getByText(/Network error/i)).toBeInTheDocument();
      });

      const retryButton = screen.getByText(/Retry/i);
      fireEvent.click(retryButton);

      await waitFor(() => {
        expect(screen.getByText('MacBook Pro')).toBeInTheDocument();
      });
    });

    it('should navigate back when back button is clicked on error', async () => {
      (apiService.getDevice as any) = vi.fn().mockRejectedValue(new Error('Network error'));

      renderWithRouter(<DeviceDetail />);

      await waitFor(() => {
        expect(screen.getByText(/Network error/i)).toBeInTheDocument();
      });

      const backButtons = screen.getAllByText(/Back/i);
      fireEvent.click(backButtons[0]);

      expect(mockNavigate).toHaveBeenCalledWith('/');
    });
  });

  describe('Device Not Found', () => {
    it('should show not found message when device is null', async () => {
      (apiService.getDevice as any) = vi.fn().mockResolvedValue({ device: null });
      (apiService.getSessions as any) = vi.fn().mockResolvedValue({ sessions: [] });

      renderWithRouter(<DeviceDetail />);

      await waitFor(() => {
        expect(screen.getByText(/Device not found/i)).toBeInTheDocument();
      });
    });

    it('should show back button when device not found', async () => {
      (apiService.getDevice as any) = vi.fn().mockResolvedValue({ device: null });
      (apiService.getSessions as any) = vi.fn().mockResolvedValue({ sessions: [] });

      renderWithRouter(<DeviceDetail />);

      await waitFor(() => {
        const backButton = screen.getByText(/Back to Devices/i);
        expect(backButton).toBeInTheDocument();
      });
    });
  });

  describe('Device Information Display', () => {
    it('should display device hostname', async () => {
      renderWithRouter(<DeviceDetail />);

      await waitFor(() => {
        expect(screen.getByText('MacBook Pro')).toBeInTheDocument();
      });
    });

    it('should display device platform and type', async () => {
      renderWithRouter(<DeviceDetail />);

      await waitFor(() => {
        expect(screen.getByText(/darwin.*laptop/i)).toBeInTheDocument();
      });
    });

    it('should display device status with correct styling', async () => {
      renderWithRouter(<DeviceDetail />);

      await waitFor(() => {
        expect(screen.getByText(/online/i)).toBeInTheDocument();
      });
    });

    it('should display last seen timestamp', async () => {
      renderWithRouter(<DeviceDetail />);

      await waitFor(() => {
        expect(screen.getByText(/Last seen:/i)).toBeInTheDocument();
      });
    });
  });

  describe('Session List Display', () => {
    it('should display sessions count', async () => {
      renderWithRouter(<DeviceDetail />);

      await waitFor(() => {
        expect(screen.getByText('3 sessions')).toBeInTheDocument();
      });
    });

    it('should display singular "session" when count is 1', async () => {
      (apiService.getSessions as any) = vi.fn().mockResolvedValue({
        sessions: [mockSessions[0]],
      });

      renderWithRouter(<DeviceDetail />);

      await waitFor(() => {
        expect(screen.getByText('1 session')).toBeInTheDocument();
      });
    });

    it('should render all sessions', async () => {
      renderWithRouter(<DeviceDetail />);

      await waitFor(() => {
        expect(screen.getByText('Working on Feature A')).toBeInTheDocument();
        expect(screen.getByText('Debugging Issue B')).toBeInTheDocument();
        expect(screen.getByText('Untitled Session')).toBeInTheDocument(); // Empty title
      });
    });

    it('should show empty state when no sessions', async () => {
      (apiService.getSessions as any) = vi.fn().mockResolvedValue({ sessions: [] });

      renderWithRouter(<DeviceDetail />);

      await waitFor(() => {
        expect(screen.getByText(/No sessions yet/i)).toBeInTheDocument();
        expect(screen.getByTestId('no-sessions')).toBeInTheDocument();
      });
    });

    it('should display session working directories', async () => {
      renderWithRouter(<DeviceDetail />);

      await waitFor(() => {
        expect(screen.getByText(/\/home\/user\/project-a/i)).toBeInTheDocument();
        expect(screen.getByText(/\/home\/user\/project-b/i)).toBeInTheDocument();
      });
    });

    it('should display session statuses with correct labels', async () => {
      renderWithRouter(<DeviceDetail />);

      await waitFor(() => {
        expect(screen.getByText('Active')).toBeInTheDocument();
        expect(screen.getByText('Paused')).toBeInTheDocument();
        expect(screen.getByText('Stopped')).toBeInTheDocument();
      });
    });
  });

  describe('Navigation', () => {
    it('should navigate back when back button is clicked', async () => {
      renderWithRouter(<DeviceDetail />);

      await waitFor(() => {
        expect(screen.getByText('MacBook Pro')).toBeInTheDocument();
      });

      const backButton = screen.getByText(/← Back to Devices/i);
      fireEvent.click(backButton);

      expect(mockNavigate).toHaveBeenCalledWith('/');
    });

    it('should navigate to session detail when session is clicked', async () => {
      renderWithRouter(<DeviceDetail />);

      await waitFor(() => {
        expect(screen.getByText('Working on Feature A')).toBeInTheDocument();
      });

      const sessionCard = screen.getByText('Working on Feature A').closest('div[data-session-id]');
      expect(sessionCard).toBeInTheDocument();
      fireEvent.click(sessionCard!);

      expect(mockNavigate).toHaveBeenCalledWith('/sessions/session-1');
    });
  });

  describe('Refresh Functionality', () => {
    it('should show refresh button', async () => {
      renderWithRouter(<DeviceDetail />);

      await waitFor(() => {
        expect(screen.getByText(/🔄 Refresh/i)).toBeInTheDocument();
      });
    });

    it('should reload data when refresh button is clicked', async () => {
      renderWithRouter(<DeviceDetail />);

      await waitFor(() => {
        expect(screen.getByText('MacBook Pro')).toBeInTheDocument();
      });

      expect(apiService.getDevice).toHaveBeenCalledTimes(1);
      expect(apiService.getSessions).toHaveBeenCalledTimes(1);

      const refreshButton = screen.getByText(/🔄 Refresh/i);
      fireEvent.click(refreshButton);

      await waitFor(() => {
        expect(apiService.getDevice).toHaveBeenCalledTimes(2);
        expect(apiService.getSessions).toHaveBeenCalledTimes(2);
      });
    });
  });

  describe('Socket.io Integration', () => {
    it('should connect to socket service on mount', async () => {
      renderWithRouter(<DeviceDetail />);

      await waitFor(() => {
        expect(socketService.connect).toHaveBeenCalled();
      });
    });

    it('should listen for session created events', async () => {
      renderWithRouter(<DeviceDetail />);

      await waitFor(() => {
        expect(socketService.onSessionCreated).toHaveBeenCalled();
      });
    });

    it('should listen for session status changed events', async () => {
      renderWithRouter(<DeviceDetail />);

      await waitFor(() => {
        expect(socketService.onSessionStatusChanged).toHaveBeenCalled();
      });
    });

    it('should cleanup socket listeners on unmount', async () => {
      const { unmount } = renderWithRouter(<DeviceDetail />);

      await waitFor(() => {
        expect(screen.getByText('MacBook Pro')).toBeInTheDocument();
      });

      unmount();

      expect(socketService.off).toHaveBeenCalledWith('session:created', expect.any(Function));
      expect(socketService.off).toHaveBeenCalledWith('session:status', expect.any(Function));
    });

    it('should add new session when session:created event is received', async () => {
      let sessionCreatedCallback: ((data: any) => void) | undefined;
      (socketService.onSessionCreated as any) = vi.fn((callback) => {
        sessionCreatedCallback = callback;
      });

      renderWithRouter(<DeviceDetail />);

      await waitFor(() => {
        expect(screen.getByText('MacBook Pro')).toBeInTheDocument();
      });

      // Simulate new session created event
      const newSession: Session = {
        id: 'session-4',
        deviceId: 'device-1',
        title: 'New Session',
        workingDirectory: '/home/user/new-project',
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      sessionCreatedCallback?.({ session: newSession });

      await waitFor(() => {
        expect(screen.getByText('New Session')).toBeInTheDocument();
      });
    });

    it('should update session when session:status event is received', async () => {
      let sessionStatusCallback: ((data: any) => void) | undefined;
      (socketService.onSessionStatusChanged as any) = vi.fn((callback) => {
        sessionStatusCallback = callback;
      });

      renderWithRouter(<DeviceDetail />);

      await waitFor(() => {
        expect(screen.getByText('Working on Feature A')).toBeInTheDocument();
      });

      // Initially should show "Active"
      expect(screen.getByText('Active')).toBeInTheDocument();

      // Simulate session status change
      const updatedSession: Session = {
        ...mockSessions[0],
        status: 'paused',
      };

      sessionStatusCallback?.({ session: updatedSession });

      await waitFor(() => {
        // Count of "Paused" should increase (was 1, now should be 2)
        const pausedElements = screen.getAllByText('Paused');
        expect(pausedElements.length).toBe(2);
      });
    });
  });

  describe('Props Override', () => {
    it('should use deviceId from props over route params', async () => {
      vi.mocked(useParams).mockReturnValue({ deviceId: 'route-device' });

      renderWithRouter(<DeviceDetail deviceId="props-device" />);

      await waitFor(() => {
        expect(apiService.getDevice).toHaveBeenCalledWith('props-device');
      });
    });
  });
});
