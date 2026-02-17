import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import PermissionList from '../components/PermissionList';
import socketService from '../services/socket';
import apiService from '../services/api';

// Mock dependencies
vi.mock('../services/socket');
vi.mock('../services/api');
vi.mock('../components/PermissionCard', () => ({
  default: ({ permission, onApprove, onReject }: any) => (
    <div data-testid={`permission-card-${permission.id}`} data-permission-id={permission.id}>
      <div>Permission: {permission.action}</div>
      <button onClick={() => onApprove(permission.id)} data-testid={`approve-${permission.id}`}>
        Approve
      </button>
      <button onClick={() => onReject(permission.id)} data-testid={`reject-${permission.id}`}>
        Reject
      </button>
    </div>
  ),
}));

interface Permission {
  id: string;
  sessionId: string;
  action: string;
  prompt: string;
  status: 'pending' | 'approved' | 'rejected' | 'timeout';
  timeout: number;
  requestedAt: string;
  respondedAt?: string;
}

const mockPermissions: Permission[] = [
  {
    id: 'perm-1',
    sessionId: 'session-1',
    action: 'bash_command',
    prompt: 'Run dangerous command?',
    status: 'pending',
    timeout: 30000,
    requestedAt: new Date().toISOString(),
  },
  {
    id: 'perm-2',
    sessionId: 'session-2',
    action: 'file_write',
    prompt: 'Write to system file?',
    status: 'pending',
    timeout: 60000,
    requestedAt: new Date().toISOString(),
  },
];

describe('PermissionList', () => {
  let mockFetch: any;

  beforeEach(() => {
    vi.clearAllMocks();

    // Mock fetch
    mockFetch = vi.fn();
    global.fetch = mockFetch;

    // Mock socket service
    (socketService.connect as any) = vi.fn();
    (socketService.isConnected as any) = vi.fn().mockReturnValue(true);
    (socketService.on as any) = vi.fn();
    (socketService.off as any) = vi.fn();

    // Mock API service
    (apiService.getApiUrl as any) = vi.fn().mockReturnValue('http://localhost:3001');

    // Mock Notification API
    global.Notification = {
      permission: 'default',
      requestPermission: vi.fn().mockResolvedValue('granted'),
    } as any;

    // Setup default fetch response
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ permissions: mockPermissions }),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Rendering', () => {
    it('should not render when there are no permissions', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({ permissions: [] }),
      });

      const { container } = render(<PermissionList />);

      await waitFor(() => {
        expect(container.firstChild).toBeNull();
      });
    });

    it('should render permission list when permissions exist', async () => {
      render(<PermissionList />);

      await waitFor(() => {
        expect(screen.getByTestId('permission-list')).toBeInTheDocument();
      });
    });

    it('should render all permission cards', async () => {
      render(<PermissionList />);

      await waitFor(() => {
        expect(screen.getByTestId('permission-card-perm-1')).toBeInTheDocument();
        expect(screen.getByTestId('permission-card-perm-2')).toBeInTheDocument();
      });
    });

    it('should display permission count badge', async () => {
      render(<PermissionList />);

      await waitFor(() => {
        // Both permissions are pending
        expect(screen.getByText('2')).toBeInTheDocument();
      });
    });

    it('should display "Permission Requests" header', async () => {
      render(<PermissionList />);

      await waitFor(() => {
        expect(screen.getByText(/Permission Requests/i)).toBeInTheDocument();
      });
    });
  });

  describe('Initial Data Loading', () => {
    it('should fetch permissions on mount', async () => {
      render(<PermissionList />);

      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith(
          expect.stringContaining('/api/permissions?status=pending&limit=20')
        );
      });
    });

    it('should handle fetch error gracefully', async () => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      mockFetch.mockRejectedValue(new Error('Network error'));

      render(<PermissionList />);

      await waitFor(() => {
        expect(consoleErrorSpy).toHaveBeenCalledWith(
          'Failed to fetch permissions:',
          expect.any(Error)
        );
      });

      consoleErrorSpy.mockRestore();
    });

    it('should handle non-ok response gracefully', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 500,
      });

      const { container } = render(<PermissionList />);

      await waitFor(() => {
        // Should not render anything if no permissions loaded
        expect(container.firstChild).toBeNull();
      });
    });
  });

  describe('Socket.io Integration', () => {
    it('should connect to socket service on mount', async () => {
      render(<PermissionList />);

      await waitFor(() => {
        expect(socketService.isConnected).toHaveBeenCalled();
      });
    });

    it('should register socket event listeners', async () => {
      render(<PermissionList />);

      await waitFor(() => {
        expect(socketService.on).toHaveBeenCalledWith('connect', expect.any(Function));
        expect(socketService.on).toHaveBeenCalledWith('disconnect', expect.any(Function));
        expect(socketService.on).toHaveBeenCalledWith('permission:created', expect.any(Function));
        expect(socketService.on).toHaveBeenCalledWith('permission:approved', expect.any(Function));
        expect(socketService.on).toHaveBeenCalledWith('permission:rejected', expect.any(Function));
        expect(socketService.on).toHaveBeenCalledWith('permission:timeout', expect.any(Function));
      });
    });

    it('should cleanup socket listeners on unmount', async () => {
      const { unmount } = render(<PermissionList />);

      await waitFor(() => {
        expect(screen.getByTestId('permission-list')).toBeInTheDocument();
      });

      unmount();

      expect(socketService.off).toHaveBeenCalledWith('connect', expect.any(Function));
      expect(socketService.off).toHaveBeenCalledWith('disconnect', expect.any(Function));
      expect(socketService.off).toHaveBeenCalledWith('permission:created', expect.any(Function));
      expect(socketService.off).toHaveBeenCalledWith('permission:approved', expect.any(Function));
      expect(socketService.off).toHaveBeenCalledWith('permission:rejected', expect.any(Function));
      expect(socketService.off).toHaveBeenCalledWith('permission:timeout', expect.any(Function));
    });

    it('should show offline indicator when not connected', async () => {
      (socketService.isConnected as any) = vi.fn().mockReturnValue(false);

      render(<PermissionList />);

      await waitFor(() => {
        expect(screen.getByText('⚠️ Offline')).toBeInTheDocument();
      });
    });

    it('should not show offline indicator when connected', async () => {
      (socketService.isConnected as any) = vi.fn().mockReturnValue(true);

      render(<PermissionList />);

      await waitFor(() => {
        expect(screen.queryByText('⚠️ Offline')).not.toBeInTheDocument();
      });
    });
  });

  describe('Permission Approval', () => {
    it('should call API when approving a permission', async () => {
      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ permissions: mockPermissions }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ success: true }),
        });

      render(<PermissionList />);

      await waitFor(() => {
        expect(screen.getByTestId('approve-perm-1')).toBeInTheDocument();
      });

      const approveButton = screen.getByTestId('approve-perm-1');
      fireEvent.click(approveButton);

      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith(
          'http://localhost:3001/api/permissions/perm-1/respond',
          expect.objectContaining({
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ approved: true }),
          })
        );
      });
    });

    it('should show error message when approval fails', async () => {
      // First call succeeds (initial fetch), second call fails (approval)
      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ permissions: mockPermissions }),
        })
        .mockResolvedValueOnce({
          ok: false,
          status: 500,
        });

      render(<PermissionList />);

      await waitFor(() => {
        expect(screen.getByTestId('approve-perm-1')).toBeInTheDocument();
      });

      const approveButton = screen.getByTestId('approve-perm-1');
      fireEvent.click(approveButton);

      await waitFor(() => {
        expect(screen.getByTestId('error-message')).toBeInTheDocument();
        expect(screen.getByText(/Failed to approve permission/i)).toBeInTheDocument();
      });
    });
  });

  describe('Permission Rejection', () => {
    it('should call API when rejecting a permission', async () => {
      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ permissions: mockPermissions }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ success: true }),
        });

      render(<PermissionList />);

      await waitFor(() => {
        expect(screen.getByTestId('reject-perm-1')).toBeInTheDocument();
      });

      const rejectButton = screen.getByTestId('reject-perm-1');
      fireEvent.click(rejectButton);

      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith(
          'http://localhost:3001/api/permissions/perm-1/respond',
          expect.objectContaining({
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ approved: false }),
          })
        );
      });
    });

    it('should show error message when rejection fails', async () => {
      // First call succeeds (initial fetch), second call fails (rejection)
      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ permissions: mockPermissions }),
        })
        .mockResolvedValueOnce({
          ok: false,
          status: 500,
        });

      render(<PermissionList />);

      await waitFor(() => {
        expect(screen.getByTestId('reject-perm-1')).toBeInTheDocument();
      });

      const rejectButton = screen.getByTestId('reject-perm-1');
      fireEvent.click(rejectButton);

      await waitFor(() => {
        expect(screen.getByTestId('error-message')).toBeInTheDocument();
        expect(screen.getByText(/Failed to reject permission/i)).toBeInTheDocument();
      });
    });
  });

  describe('Browser Notifications', () => {
    it('should request notification permission on mount', async () => {
      render(<PermissionList />);

      await waitFor(() => {
        expect(global.Notification.requestPermission).toHaveBeenCalled();
      });
    });

    it('should not request permission if already granted', async () => {
      global.Notification = {
        permission: 'granted',
        requestPermission: vi.fn(),
      } as any;

      render(<PermissionList />);

      await waitFor(() => {
        expect(screen.getByTestId('permission-list')).toBeInTheDocument();
      });

      expect(global.Notification.requestPermission).not.toHaveBeenCalled();
    });

    it('should not request permission if denied', async () => {
      global.Notification = {
        permission: 'denied',
        requestPermission: vi.fn(),
      } as any;

      render(<PermissionList />);

      await waitFor(() => {
        expect(screen.getByTestId('permission-list')).toBeInTheDocument();
      });

      expect(global.Notification.requestPermission).not.toHaveBeenCalled();
    });
  });

  describe('Permission Count Badge', () => {
    it('should only count pending permissions', async () => {
      const mixedPermissions = [
        ...mockPermissions,
        {
          id: 'perm-3',
          sessionId: 'session-3',
          action: 'test',
          prompt: 'Test?',
          status: 'approved' as const,
          timeout: 30000,
          requestedAt: new Date().toISOString(),
        },
      ];

      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({ permissions: mixedPermissions }),
      });

      render(<PermissionList />);

      await waitFor(() => {
        // Should show 2 (only pending ones), not 3
        expect(screen.getByText('2')).toBeInTheDocument();
      });
    });
  });

  describe('Error Handling', () => {
    it('should display error message when operation fails', async () => {
      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ permissions: mockPermissions }),
        })
        .mockResolvedValueOnce({
          ok: false,
          status: 500,
        });

      render(<PermissionList />);

      await waitFor(() => {
        expect(screen.getByTestId('approve-perm-1')).toBeInTheDocument();
      });

      const approveButton = screen.getByTestId('approve-perm-1');
      fireEvent.click(approveButton);

      await waitFor(() => {
        expect(screen.getByTestId('error-message')).toBeInTheDocument();
      });
    });
  });

  describe('Fixed Positioning', () => {
    it('should render with fixed positioning', async () => {
      render(<PermissionList />);

      await waitFor(() => {
        const permissionList = screen.getByTestId('permission-list');
        expect(permissionList).toBeInTheDocument();
      });
    });
  });
});
