import { useState, useEffect } from 'react';
import socketService from '../services/socket';
import apiService from '../services/api';
import PermissionCard from './PermissionCard';

interface Permission {
  id: string;
  sessionId: string;
  action: string;
  prompt: string;
  status: 'pending' | 'approved' | 'rejected' | 'timeout';
  timeout: number;
  requestedAt: string | Date;
  respondedAt?: string | Date;
  session?: {
    id: string;
    title?: string;
    device?: {
      id: string;
      hostname: string;
    };
  };
}

function PermissionList() {
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Request notification permission on mount
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  // Helper function to show browser notification
  const showBrowserNotification = (permission: Permission) => {
    if ('Notification' in window && Notification.permission === 'granted') {
      const notification = new Notification('New Permission Request', {
        body: `Action: ${permission.action}\n${permission.prompt.substring(0, 100)}...`,
        icon: '/favicon.ico',
        tag: permission.id,
        requireInteraction: true,
      });

      notification.onclick = () => {
        window.focus();
        notification.close();
      };
    }
  };

  useEffect(() => {
    // Fetch initial permissions (pending ones)
    const fetchPermissions = async () => {
      try {
        const response = await fetch(
          `${apiService.getApiUrl()}/api/permissions?status=pending&limit=20`
        );
        if (response.ok) {
          const data = await response.json();
          setPermissions(data.permissions || []);
        }
      } catch (error) {
        console.error('Failed to fetch permissions:', error);
      }
    };

    fetchPermissions();

    // Connect to Socket.io if not already connected
    if (!socketService.isConnected()) {
      // Connect with optional auth token (authToken would come from auth context in real app)
      socketService.connect('test-permission-token');
    }

    setIsConnected(socketService.isConnected());

    // Listen for connection status changes
    const handleConnect = () => {
      console.log('PermissionList: Socket connected');
      setIsConnected(true);
    };

    const handleDisconnect = () => {
      console.log('PermissionList: Socket disconnected');
      setIsConnected(false);
    };

    socketService.on('connect', handleConnect);
    socketService.on('disconnect', handleDisconnect);

    // Listen for new permission requests
    const handlePermissionCreated = (data: { permission: Permission }) => {
      console.log('New permission created:', data.permission);

      // Show browser notification
      showBrowserNotification(data.permission);

      setPermissions((prev) => {
        // Check if permission already exists
        const exists = prev.some((p) => p.id === data.permission.id);
        if (exists) return prev;
        // Add new permission at the top
        return [data.permission, ...prev];
      });
    };

    // Listen for permission approval events
    const handlePermissionApproved = (data: { permission: Permission }) => {
      console.log('Permission approved:', data.permission);
      setPermissions((prev) =>
        prev.map((p) =>
          p.id === data.permission.id ? { ...p, status: 'approved', respondedAt: new Date() } : p
        )
      );

      // Remove approved permission after 3 seconds
      setTimeout(() => {
        setPermissions((prev) => prev.filter((p) => p.id !== data.permission.id));
      }, 3000);
    };

    // Listen for permission rejection events
    const handlePermissionRejected = (data: { permission: Permission }) => {
      console.log('Permission rejected:', data.permission);
      setPermissions((prev) =>
        prev.map((p) =>
          p.id === data.permission.id ? { ...p, status: 'rejected', respondedAt: new Date() } : p
        )
      );

      // Remove rejected permission after 3 seconds
      setTimeout(() => {
        setPermissions((prev) => prev.filter((p) => p.id !== data.permission.id));
      }, 3000);
    };

    // Listen for permission timeout events
    const handlePermissionTimeout = (data: { permission: Permission }) => {
      console.log('Permission timed out:', data.permission);
      setPermissions((prev) =>
        prev.map((p) =>
          p.id === data.permission.id ? { ...p, status: 'timeout', respondedAt: new Date() } : p
        )
      );

      // Remove timed out permission after 3 seconds
      setTimeout(() => {
        setPermissions((prev) => prev.filter((p) => p.id !== data.permission.id));
      }, 3000);
    };

    socketService.on('permission:created', handlePermissionCreated);
    socketService.on('permission:approved', handlePermissionApproved);
    socketService.on('permission:rejected', handlePermissionRejected);
    socketService.on('permission:timeout', handlePermissionTimeout);

    // Cleanup
    return () => {
      socketService.off('connect', handleConnect);
      socketService.off('disconnect', handleDisconnect);
      socketService.off('permission:created', handlePermissionCreated);
      socketService.off('permission:approved', handlePermissionApproved);
      socketService.off('permission:rejected', handlePermissionRejected);
      socketService.off('permission:timeout', handlePermissionTimeout);
    };
  }, []);

  const handleApprove = async (permissionId: string) => {
    try {
      setError(null);
      const response = await fetch(
        `${apiService.getApiUrl()}/api/permissions/${permissionId}/respond`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ approved: true }),
        }
      );

      if (!response.ok) {
        throw new Error('Failed to approve permission');
      }

      const data = await response.json();
      console.log('Permission approved successfully:', data);

      // Update local state
      setPermissions((prev) =>
        prev.map((p) =>
          p.id === permissionId ? { ...p, status: 'approved', respondedAt: new Date() } : p
        )
      );

      // Remove after 2 seconds
      setTimeout(() => {
        setPermissions((prev) => prev.filter((p) => p.id !== permissionId));
      }, 2000);
    } catch (error) {
      console.error('Failed to approve permission:', error);
      setError(
        error instanceof Error ? error.message : 'Failed to approve permission. Please try again.'
      );
      // Clear error after 5 seconds
      setTimeout(() => setError(null), 5000);
    }
  };

  const handleReject = async (permissionId: string) => {
    try {
      setError(null);
      const response = await fetch(
        `${apiService.getApiUrl()}/api/permissions/${permissionId}/respond`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ approved: false }),
        }
      );

      if (!response.ok) {
        throw new Error('Failed to reject permission');
      }

      const data = await response.json();
      console.log('Permission rejected successfully:', data);

      // Update local state
      setPermissions((prev) =>
        prev.map((p) =>
          p.id === permissionId ? { ...p, status: 'rejected', respondedAt: new Date() } : p
        )
      );

      // Remove after 2 seconds
      setTimeout(() => {
        setPermissions((prev) => prev.filter((p) => p.id !== permissionId));
      }, 2000);
    } catch (error) {
      console.error('Failed to reject permission:', error);
      setError(
        error instanceof Error ? error.message : 'Failed to reject permission. Please try again.'
      );
      // Clear error after 5 seconds
      setTimeout(() => setError(null), 5000);
    }
  };

  if (permissions.length === 0) {
    return null; // Don't show anything if no permissions
  }

  return (
    <div
      className="fixed right-4 top-4 w-96 max-h-screen overflow-y-auto z-50"
      data-testid="permission-list"
    >
      <div className="bg-gray-800/95 backdrop-blur-sm rounded-lg p-4 shadow-2xl border border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            🔐 Permission Requests
            {permissions.length > 0 && (
              <span className="bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                {permissions.filter((p) => p.status === 'pending').length}
              </span>
            )}
          </h2>
          {!isConnected && <span className="text-xs text-yellow-500">⚠️ Offline</span>}
        </div>

        {/* Error message display */}
        {error && (
          <div
            className="mb-3 bg-red-900/50 border border-red-500 rounded p-3 text-sm text-red-200"
            data-testid="error-message"
          >
            ❌ {error}
          </div>
        )}

        <div className="space-y-3">
          {permissions.map((permission) => (
            <PermissionCard
              key={permission.id}
              permission={permission}
              onApprove={handleApprove}
              onReject={handleReject}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default PermissionList;
