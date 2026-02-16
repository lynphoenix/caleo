import { useState, useEffect } from 'react';

interface Permission {
  id: string;
  sessionId: string;
  action: string;
  prompt: string;
  status: 'pending' | 'approved' | 'rejected' | 'timeout';
  timeout: number;
  requestedAt: string | Date;
  respondedAt?: string | Date;
}

interface PermissionCardProps {
  permission: Permission;
  onApprove: (permissionId: string) => void;
  onReject: (permissionId: string) => void;
}

function PermissionCard({ permission, onApprove, onReject }: PermissionCardProps) {
  const [timeRemaining, setTimeRemaining] = useState<number>(0);
  const [isResponding, setIsResponding] = useState(false);

  // Calculate time remaining
  useEffect(() => {
    if (permission.status !== 'pending') {
      setTimeRemaining(0);
      return;
    }

    const calculateTimeRemaining = () => {
      const requestedTime = new Date(permission.requestedAt).getTime();
      const now = Date.now();
      const elapsed = now - requestedTime;
      const remaining = Math.max(0, permission.timeout - elapsed);
      setTimeRemaining(remaining);

      if (remaining === 0) {
        // Permission timed out
        return;
      }
    };

    // Calculate immediately
    calculateTimeRemaining();

    // Update every second
    const interval = setInterval(calculateTimeRemaining, 1000);

    return () => clearInterval(interval);
  }, [permission.requestedAt, permission.timeout, permission.status]);

  const handleApprove = async () => {
    if (isResponding || permission.status !== 'pending') return;
    setIsResponding(true);
    try {
      await onApprove(permission.id);
    } finally {
      setIsResponding(false);
    }
  };

  const handleReject = async () => {
    if (isResponding || permission.status !== 'pending') return;
    setIsResponding(true);
    try {
      await onReject(permission.id);
    } finally {
      setIsResponding(false);
    }
  };

  // Format action for display
  const formatAction = (action: string): string => {
    return action
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (char) => char.toUpperCase());
  };

  // Format time remaining
  const formatTimeRemaining = (ms: number): string => {
    const seconds = Math.ceil(ms / 1000);
    if (seconds >= 60) {
      const minutes = Math.floor(seconds / 60);
      const remainingSeconds = seconds % 60;
      return `${minutes}m ${remainingSeconds}s`;
    }
    return `${seconds}s`;
  };

  // Status styling
  const statusStyles = {
    pending: {
      border: 'border-yellow-500',
      bg: 'bg-yellow-500/10',
      text: 'text-yellow-500',
      icon: '⏳',
      label: 'Pending',
    },
    approved: {
      border: 'border-green-500',
      bg: 'bg-green-500/10',
      text: 'text-green-500',
      icon: '✅',
      label: 'Approved',
    },
    rejected: {
      border: 'border-red-500',
      bg: 'bg-red-500/10',
      text: 'text-red-500',
      icon: '❌',
      label: 'Rejected',
    },
    timeout: {
      border: 'border-gray-500',
      bg: 'bg-gray-500/10',
      text: 'text-gray-500',
      icon: '⏰',
      label: 'Timed Out',
    },
  };

  const style = statusStyles[permission.status];

  return (
    <div
      className={`rounded-lg p-4 border-2 ${style.border} ${style.bg} transition-all duration-300`}
      data-permission-id={permission.id}
      data-testid="permission-card"
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{style.icon}</span>
          <div>
            <h3 className="font-semibold text-white" data-testid="permission-action">
              {formatAction(permission.action)}
            </h3>
            <p className={`text-sm ${style.text} font-medium`} data-testid="permission-status">
              {style.label}
            </p>
          </div>
        </div>
        {permission.status === 'pending' && timeRemaining > 0 && (
          <div className="text-right">
            <p className="text-xs text-gray-400">Time remaining</p>
            <p
              className={`text-lg font-mono font-bold ${timeRemaining < 10000 ? 'text-red-500' : 'text-yellow-500'}`}
              data-testid="permission-countdown"
            >
              {formatTimeRemaining(timeRemaining)}
            </p>
          </div>
        )}
      </div>

      {/* Prompt */}
      <div className="mb-4 bg-gray-900/50 rounded p-3 border border-gray-700">
        <p className="text-sm text-gray-400 mb-1 font-semibold">Prompt:</p>
        <p className="text-white whitespace-pre-wrap" data-testid="permission-prompt">
          {permission.prompt}
        </p>
      </div>

      {/* Action buttons */}
      {permission.status === 'pending' && timeRemaining > 0 && (
        <div className="flex gap-3">
          <button
            onClick={handleApprove}
            disabled={isResponding || timeRemaining === 0}
            className="flex-1 bg-green-600 hover:bg-green-700 disabled:bg-green-800 disabled:cursor-not-allowed text-white font-semibold py-2 px-4 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 focus:ring-offset-gray-900"
            data-action="approve"
            data-testid="permission-approve-button"
          >
            {isResponding ? 'Approving...' : '✓ Approve'}
          </button>
          <button
            onClick={handleReject}
            disabled={isResponding || timeRemaining === 0}
            className="flex-1 bg-red-600 hover:bg-red-700 disabled:bg-red-800 disabled:cursor-not-allowed text-white font-semibold py-2 px-4 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-gray-900"
            data-action="reject"
            data-testid="permission-reject-button"
          >
            {isResponding ? 'Rejecting...' : '✗ Reject'}
          </button>
        </div>
      )}

      {/* Show disabled buttons for timeout */}
      {permission.status === 'timeout' && (
        <div className="flex gap-3">
          <button
            disabled
            className="flex-1 bg-gray-700 cursor-not-allowed text-gray-500 font-semibold py-2 px-4 rounded-lg"
            data-testid="permission-approve-button"
          >
            ✓ Approve
          </button>
          <button
            disabled
            className="flex-1 bg-gray-700 cursor-not-allowed text-gray-500 font-semibold py-2 px-4 rounded-lg"
            data-testid="permission-reject-button"
          >
            ✗ Reject
          </button>
        </div>
      )}

      {/* Response time (for completed permissions) */}
      {permission.respondedAt && (
        <div className="mt-3 text-xs text-gray-500">
          Responded at: {new Date(permission.respondedAt).toLocaleTimeString()}
        </div>
      )}
    </div>
  );
}

export default PermissionCard;
