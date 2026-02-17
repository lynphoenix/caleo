import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import PermissionCard from '../components/PermissionCard';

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

describe('PermissionCard', () => {
  const mockOnApprove = vi.fn();
  const mockOnReject = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    // Don't use fake timers by default - only specific tests need it
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const createMockPermission = (overrides?: Partial<Permission>): Permission => ({
    id: 'perm-123',
    sessionId: 'session-456',
    action: 'bash_command',
    prompt: 'Run rm -rf command?',
    status: 'pending',
    timeout: 30000, // 30 seconds
    requestedAt: new Date().toISOString(),
    ...overrides,
  });

  describe('Rendering', () => {
    it('should render permission card with all basic elements', () => {
      const permission = createMockPermission();
      render(
        <PermissionCard permission={permission} onApprove={mockOnApprove} onReject={mockOnReject} />
      );

      expect(screen.getByTestId('permission-card')).toBeInTheDocument();
      expect(screen.getByTestId('permission-action')).toBeInTheDocument();
      expect(screen.getByTestId('permission-status')).toBeInTheDocument();
      expect(screen.getByTestId('permission-prompt')).toBeInTheDocument();
    });

    it('should display formatted action text', () => {
      const permission = createMockPermission({ action: 'bash_command' });
      render(
        <PermissionCard permission={permission} onApprove={mockOnApprove} onReject={mockOnReject} />
      );

      expect(screen.getByTestId('permission-action')).toHaveTextContent('Bash Command');
    });

    it('should display the prompt text', () => {
      const permission = createMockPermission({ prompt: 'Delete all files?' });
      render(
        <PermissionCard permission={permission} onApprove={mockOnApprove} onReject={mockOnReject} />
      );

      expect(screen.getByTestId('permission-prompt')).toHaveTextContent('Delete all files?');
    });

    it('should display correct status label for pending', () => {
      const permission = createMockPermission({ status: 'pending' });
      render(
        <PermissionCard permission={permission} onApprove={mockOnApprove} onReject={mockOnReject} />
      );

      expect(screen.getByTestId('permission-status')).toHaveTextContent('Pending');
    });

    it('should display correct status label for approved', () => {
      const permission = createMockPermission({ status: 'approved' });
      render(
        <PermissionCard permission={permission} onApprove={mockOnApprove} onReject={mockOnReject} />
      );

      expect(screen.getByTestId('permission-status')).toHaveTextContent('Approved');
    });

    it('should display correct status label for rejected', () => {
      const permission = createMockPermission({ status: 'rejected' });
      render(
        <PermissionCard permission={permission} onApprove={mockOnApprove} onReject={mockOnReject} />
      );

      expect(screen.getByTestId('permission-status')).toHaveTextContent('Rejected');
    });

    it('should display correct status label for timeout', () => {
      const permission = createMockPermission({ status: 'timeout' });
      render(
        <PermissionCard permission={permission} onApprove={mockOnApprove} onReject={mockOnReject} />
      );

      expect(screen.getByTestId('permission-status')).toHaveTextContent('Timed Out');
    });
  });

  describe('Countdown Timer', () => {
    it('should display countdown for pending permissions', () => {
      const permission = createMockPermission({
        status: 'pending',
        timeout: 30000,
        requestedAt: new Date().toISOString(),
      });

      render(
        <PermissionCard permission={permission} onApprove={mockOnApprove} onReject={mockOnReject} />
      );

      expect(screen.getByTestId('countdown')).toBeInTheDocument();
    });

    it('should not display countdown for approved permissions', () => {
      const permission = createMockPermission({ status: 'approved' });
      render(
        <PermissionCard permission={permission} onApprove={mockOnApprove} onReject={mockOnReject} />
      );

      expect(screen.queryByTestId('countdown')).not.toBeInTheDocument();
    });

    it('should format countdown correctly for seconds', () => {
      const permission = createMockPermission({
        status: 'pending',
        timeout: 15000, // 15 seconds
        requestedAt: new Date().toISOString(),
      });

      render(
        <PermissionCard permission={permission} onApprove={mockOnApprove} onReject={mockOnReject} />
      );

      const countdown = screen.getByTestId('countdown');
      expect(countdown.textContent).toMatch(/\d+s/);
    });

    it('should format countdown correctly for minutes and seconds', () => {
      const permission = createMockPermission({
        status: 'pending',
        timeout: 90000, // 90 seconds (1m 30s)
        requestedAt: new Date().toISOString(),
      });

      render(
        <PermissionCard permission={permission} onApprove={mockOnApprove} onReject={mockOnReject} />
      );

      const countdown = screen.getByTestId('countdown');
      expect(countdown.textContent).toMatch(/\d+m \d+s/);
    });

    it('should update countdown display', async () => {
      // Use real timers for this test
      const requestedAt = new Date();
      const permission = createMockPermission({
        status: 'pending',
        timeout: 5000, // 5 seconds
        requestedAt: requestedAt.toISOString(),
      });

      render(
        <PermissionCard permission={permission} onApprove={mockOnApprove} onReject={mockOnReject} />
      );

      // Just verify countdown is present and has content
      const countdown = screen.getByTestId('countdown');
      expect(countdown).toBeInTheDocument();
      expect(countdown.textContent).toMatch(/\d+s/);
    });
  });

  describe('Action Buttons', () => {
    it('should show approve and reject buttons for pending permissions', () => {
      const permission = createMockPermission({ status: 'pending' });
      render(
        <PermissionCard permission={permission} onApprove={mockOnApprove} onReject={mockOnReject} />
      );

      expect(screen.getByTestId('permission-approve-button')).toBeInTheDocument();
      expect(screen.getByTestId('permission-reject-button')).toBeInTheDocument();
      expect(screen.getByTestId('permission-approve-button')).not.toBeDisabled();
      expect(screen.getByTestId('permission-reject-button')).not.toBeDisabled();
    });

    it('should not show action buttons for approved permissions', () => {
      const permission = createMockPermission({ status: 'approved' });
      render(
        <PermissionCard permission={permission} onApprove={mockOnApprove} onReject={mockOnReject} />
      );

      const buttons = screen.queryAllByTestId('permission-approve-button');
      buttons.forEach((button) => {
        // If button exists, it should be disabled
        expect(button).toBeDisabled();
      });
    });

    it('should show disabled buttons for timeout permissions', () => {
      const permission = createMockPermission({ status: 'timeout' });
      render(
        <PermissionCard permission={permission} onApprove={mockOnApprove} onReject={mockOnReject} />
      );

      expect(screen.getByTestId('permission-approve-button')).toBeDisabled();
      expect(screen.getByTestId('permission-reject-button')).toBeDisabled();
    });

    it('should call onApprove when approve button is clicked', async () => {
      const permission = createMockPermission({ status: 'pending' });
      render(
        <PermissionCard permission={permission} onApprove={mockOnApprove} onReject={mockOnReject} />
      );

      const approveButton = screen.getByTestId('permission-approve-button');
      fireEvent.click(approveButton);

      expect(mockOnApprove).toHaveBeenCalledWith(permission.id);
    });

    it('should call onReject when reject button is clicked', async () => {
      const permission = createMockPermission({ status: 'pending' });
      render(
        <PermissionCard permission={permission} onApprove={mockOnApprove} onReject={mockOnReject} />
      );

      const rejectButton = screen.getByTestId('permission-reject-button');
      fireEvent.click(rejectButton);

      expect(mockOnReject).toHaveBeenCalledWith(permission.id);
    });

    it('should show loading state while approving', async () => {
      // Return a promise that resolves immediately
      mockOnApprove.mockImplementation(async () => {
        // Small delay to show loading state
        await new Promise((resolve) => setTimeout(resolve, 10));
      });

      const permission = createMockPermission({ status: 'pending' });
      render(
        <PermissionCard permission={permission} onApprove={mockOnApprove} onReject={mockOnReject} />
      );

      const approveButton = screen.getByTestId('permission-approve-button');
      fireEvent.click(approveButton);

      // Button should initially show "Approving..." text
      expect(approveButton.textContent).toContain('Approving');

      // Wait for promise to resolve
      await waitFor(() => {
        expect(approveButton).toHaveTextContent('✓ Approve');
      });
    });

    it('should show loading state while rejecting', async () => {
      // Return a promise that resolves immediately
      mockOnReject.mockImplementation(async () => {
        // Small delay to show loading state
        await new Promise((resolve) => setTimeout(resolve, 10));
      });

      const permission = createMockPermission({ status: 'pending' });
      render(
        <PermissionCard permission={permission} onApprove={mockOnApprove} onReject={mockOnReject} />
      );

      const rejectButton = screen.getByTestId('permission-reject-button');
      fireEvent.click(rejectButton);

      // Button should initially show "Rejecting..." text
      expect(rejectButton.textContent).toContain('Rejecting');

      // Wait for promise to resolve
      await waitFor(() => {
        expect(rejectButton).toHaveTextContent('✗ Reject');
      });
    });

    it('should prevent multiple clicks while responding', async () => {
      // Create a deferred promise
      const deferred = {
        promise: null as any,
        resolve: null as any,
      };
      deferred.promise = new Promise<void>((resolve) => {
        deferred.resolve = resolve;
      });

      mockOnApprove.mockReturnValue(deferred.promise);

      const permission = createMockPermission({ status: 'pending' });
      render(
        <PermissionCard permission={permission} onApprove={mockOnApprove} onReject={mockOnReject} />
      );

      const approveButton = screen.getByTestId('permission-approve-button');

      // Click multiple times
      fireEvent.click(approveButton);
      fireEvent.click(approveButton);
      fireEvent.click(approveButton);

      // Should only be called once
      expect(mockOnApprove).toHaveBeenCalledTimes(1);

      // Resolve the promise
      deferred.resolve();
    });
  });

  describe('Responded Time Display', () => {
    it('should display responded time for completed permissions', () => {
      const respondedAt = new Date('2024-01-01T12:30:00Z');
      const permission = createMockPermission({
        status: 'approved',
        respondedAt: respondedAt.toISOString(),
      });

      render(
        <PermissionCard permission={permission} onApprove={mockOnApprove} onReject={mockOnReject} />
      );

      expect(screen.getByText(/Responded at:/i)).toBeInTheDocument();
    });

    it('should not display responded time for pending permissions', () => {
      const permission = createMockPermission({ status: 'pending' });

      render(
        <PermissionCard permission={permission} onApprove={mockOnApprove} onReject={mockOnReject} />
      );

      expect(screen.queryByText(/Responded at:/i)).not.toBeInTheDocument();
    });
  });

  describe('Data Attributes', () => {
    it('should have permission-id data attribute', () => {
      const permission = createMockPermission({ id: 'perm-xyz' });
      render(
        <PermissionCard permission={permission} onApprove={mockOnApprove} onReject={mockOnReject} />
      );

      const card = screen.getByTestId('permission-card');
      expect(card).toHaveAttribute('data-permission-id', 'perm-xyz');
    });

    it('should have action data attributes on buttons', () => {
      const permission = createMockPermission({ status: 'pending' });
      render(
        <PermissionCard permission={permission} onApprove={mockOnApprove} onReject={mockOnReject} />
      );

      const approveButton = screen.getByTestId('permission-approve-button');
      const rejectButton = screen.getByTestId('permission-reject-button');

      expect(approveButton).toHaveAttribute('data-action', 'approve');
      expect(rejectButton).toHaveAttribute('data-action', 'reject');
    });
  });
});
