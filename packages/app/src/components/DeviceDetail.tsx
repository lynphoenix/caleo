import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import apiService from '../services/api';
import socketService from '../services/socket';
import { useDeviceStore } from '../stores/deviceStore';
import { useSessionStore } from '../stores/sessionStore';
import type { Device, Session } from '../types';

interface SessionCardProps {
  session: Session;
  onClick?: (session: Session) => void;
}

function SessionCard({ session, onClick }: SessionCardProps) {
  const statusColors = {
    active: 'bg-green-500',
    paused: 'bg-yellow-500',
    stopped: 'bg-gray-500',
  };

  const statusLabels = {
    active: 'Active',
    paused: 'Paused',
    stopped: 'Stopped',
  };

  return (
    <div
      className="bg-gray-800 rounded-lg p-4 hover:bg-gray-750 transition-colors cursor-pointer border border-gray-700 hover:border-gray-600"
      onClick={() => onClick?.(session)}
      data-session-id={session.id}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <h3 className="font-semibold text-lg text-white mb-1" data-testid="session-title">
            {session.title || 'Untitled Session'}
          </h3>
          <p
            className="text-sm text-gray-400 font-mono truncate"
            data-testid="session-working-directory"
          >
            📁 {session.workingDirectory || '/'}
          </p>
        </div>
        <div className="ml-4">
          <span
            className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium text-white ${
              statusColors[session.status] || 'bg-gray-500'
            }`}
            data-testid="session-status"
          >
            {statusLabels[session.status] || session.status}
          </span>
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-gray-700">
        <div className="grid grid-cols-2 gap-2 text-xs text-gray-400">
          <div data-testid="session-created">
            <span className="text-gray-500">Started:</span>
            <span className="ml-1">{new Date(session.createdAt).toLocaleString()}</span>
          </div>
          <div data-testid="session-updated">
            <span className="text-gray-500">Updated:</span>
            <span className="ml-1">{new Date(session.updatedAt).toLocaleTimeString()}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

interface DeviceDetailProps {
  deviceId?: string;
}

export default function DeviceDetail({ deviceId: propDeviceId }: DeviceDetailProps) {
  const { deviceId: routeDeviceId } = useParams<{ deviceId: string }>();
  const navigate = useNavigate();
  const deviceId = propDeviceId || routeDeviceId;

  // Local loading/error states for this component
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Use Zustand stores for data
  const currentDevice = useDeviceStore((state) => state.currentDevice);
  const setCurrentDevice = useDeviceStore((state) => state.setCurrentDevice);

  const sessions = useSessionStore((state) => state.sessions);
  const setSessions = useSessionStore((state) => state.setSessions);
  const addSession = useSessionStore((state) => state.addSession);
  const updateSession = useSessionStore((state) => state.updateSession);

  // Fetch device and sessions on mount
  useEffect(() => {
    if (deviceId) {
      loadDeviceAndSessions();
    }
  }, [deviceId]);

  // Set up Socket.io for real-time updates
  useEffect(() => {
    if (!deviceId) return;

    // Connect to Socket.io
    socketService.connect();

    // Listen for new session creations
    const handleSessionCreated = ({ session }: { session: Session }) => {
      console.log('New session created:', session);
      if (session.deviceId === deviceId) {
        const existingSession = sessions.find((s) => s.id === session.id);
        if (existingSession) {
          updateSession(session.id, session);
        } else {
          addSession(session);
        }
      }
    };

    // Listen for session status changes
    const handleSessionStatus = ({ session }: { session: Session }) => {
      console.log('Session status changed:', session);
      if (session.deviceId === deviceId) {
        updateSession(session.id, session);
      }
    };

    socketService.onSessionCreated(handleSessionCreated);
    socketService.onSessionStatusChanged(handleSessionStatus);

    // Cleanup on unmount
    return () => {
      socketService.off('session:created', handleSessionCreated);
      socketService.off('session:status', handleSessionStatus);
    };
  }, [deviceId]);

  const loadDeviceAndSessions = async () => {
    if (!deviceId) return;

    try {
      setLoading(true);
      setError(null);

      // Load device details
      const deviceResponse = await apiService.getDevice(deviceId);
      setCurrentDevice(deviceResponse.device);

      // Load sessions for this device
      const sessionsResponse = await apiService.getSessions(deviceId);
      setSessions(sessionsResponse.sessions);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load device details');
      console.error('Error loading device and sessions:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSessionClick = (session: Session) => {
    // In a real app, this would navigate to session detail page
    console.log('Selected session:', session);
    if (navigate) {
      navigate(`/sessions/${session.id}`);
    }
  };

  const handleBackClick = () => {
    if (navigate) {
      navigate('/');
    }
  };

  if (loading) {
    return (
      <div className="bg-gray-800 rounded-lg p-8 text-center">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
        <p className="mt-4 text-gray-400">Loading device details...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-900/50 border border-red-500 rounded-lg p-6">
        <p className="text-red-200">❌ {error}</p>
        <div className="mt-4 space-x-3">
          <button
            onClick={loadDeviceAndSessions}
            className="px-4 py-2 bg-red-700 hover:bg-red-600 rounded transition-colors"
          >
            Retry
          </button>
          <button
            onClick={handleBackClick}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded transition-colors"
          >
            Back
          </button>
        </div>
      </div>
    );
  }

  if (!currentDevice) {
    return (
      <div className="bg-gray-800 rounded-lg p-8 text-center">
        <p className="text-gray-400 text-lg">Device not found</p>
        <button
          onClick={handleBackClick}
          className="mt-4 px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded transition-colors"
        >
          Back to Devices
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Device Header */}
      <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
        <div className="flex items-center justify-between">
          <div>
            <button
              onClick={handleBackClick}
              className="text-gray-400 hover:text-white mb-3 inline-flex items-center gap-2 transition-colors"
            >
              ← Back to Devices
            </button>
            <h1 className="text-3xl font-bold text-white">{currentDevice.hostname}</h1>
            <p className="text-gray-400 mt-2 capitalize">
              {currentDevice.platform} · {currentDevice.type}
            </p>
          </div>
          <div className="text-right">
            <div className="flex items-center gap-2 justify-end mb-2">
              <span
                className={`h-3 w-3 rounded-full ${
                  currentDevice.status === 'online'
                    ? 'bg-green-500'
                    : currentDevice.status === 'idle'
                      ? 'bg-yellow-500'
                      : 'bg-gray-500'
                } animate-pulse`}
              />
              <span className="text-sm text-gray-300 capitalize">{currentDevice.status}</span>
            </div>
            <p className="text-xs text-gray-500">
              Last seen: {new Date(currentDevice.lastSeenAt).toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {/* Sessions Section */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-2xl font-bold text-white">Sessions</h2>
            <p className="text-gray-400 mt-1">
              {sessions.length} {sessions.length === 1 ? 'session' : 'sessions'}
            </p>
          </div>
          <button
            onClick={loadDeviceAndSessions}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded transition-colors text-sm"
          >
            🔄 Refresh
          </button>
        </div>

        {sessions.length === 0 ? (
          <div className="bg-gray-800 rounded-lg p-8 text-center" data-testid="no-sessions">
            <div className="text-6xl mb-4">📝</div>
            <p className="text-gray-400 text-lg mb-2 font-semibold">No sessions yet</p>
            <p className="text-sm text-gray-500 mb-4">
              Sessions will appear here when you start Claude Code on this device
            </p>
            <div className="bg-gray-900 rounded p-4 text-left text-sm font-mono text-gray-400 max-w-md mx-auto">
              <p className="text-gray-500 mb-2">
                # Start Claude Code on device &quot;{currentDevice?.hostname}&quot;:
              </p>
              <p className="text-gray-300">claude-code</p>
              <p className="text-gray-500 mt-3 mb-2"># Or with a specific project:</p>
              <p className="text-gray-300">cd /path/to/project && claude-code</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4" data-testid="sessions-list">
            {sessions.map((session) => (
              <SessionCard key={session.id} session={session} onClick={handleSessionClick} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
