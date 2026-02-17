import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import App from '../App';

// Mock config
vi.mock('../config', () => ({
  default: {
    API_URL: 'http://localhost:3001',
    WS_URL: 'http://localhost:3001',
  },
}));

// Mock child components to isolate App.tsx testing
vi.mock('../components/DeviceList', () => ({
  default: ({ onDeviceClick }: any) => <div data-testid="device-list">Device List Mock</div>,
}));

vi.mock('../components/DeviceDetail', () => ({
  default: () => <div data-testid="device-detail">Device Detail Mock</div>,
}));

vi.mock('../components/SessionDetail', () => ({
  default: () => <div data-testid="session-detail">Session Detail Mock</div>,
}));

vi.mock('../components/PermissionList', () => ({
  default: () => <div data-testid="permission-list">Permission List Mock</div>,
}));

describe('App', () => {
  beforeEach(() => {
    // Mock fetch for health checks
    global.fetch = vi.fn();
    vi.clearAllMocks();
  });

  it('should render without crashing', () => {
    (global.fetch as any).mockResolvedValue({
      json: async () => ({ status: 'ok', timestamp: new Date().toISOString() }),
    });

    const { container } = render(<App />);

    expect(container).toBeInTheDocument();
  });

  it('should show backend connection status when healthy', async () => {
    const mockHealth = { status: 'ok', timestamp: new Date().toISOString() };
    (global.fetch as any).mockResolvedValue({
      json: async () => mockHealth,
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/Backend API: ok/i)).toBeInTheDocument();
    });
  });

  it('should show error when backend connection fails', async () => {
    (global.fetch as any).mockRejectedValue(new Error('Connection failed'));

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/Failed to connect to backend API/i)).toBeInTheDocument();
    });
  });

  it('should show loading state initially', () => {
    (global.fetch as any).mockImplementation(
      () =>
        new Promise((resolve) => {
          setTimeout(() => {
            resolve({
              json: async () => ({ status: 'ok', timestamp: new Date().toISOString() }),
            });
          }, 100);
        })
    );

    render(<App />);

    expect(screen.getByText(/Checking backend connection/i)).toBeInTheDocument();
  });

  it('should render header with app name', () => {
    (global.fetch as any).mockResolvedValue({
      json: async () => ({ status: 'ok', timestamp: new Date().toISOString() }),
    });

    render(<App />);

    expect(screen.getByRole('heading', { name: /Caleo/i })).toBeInTheDocument();
  });

  it('should include theme toggle', () => {
    (global.fetch as any).mockResolvedValue({
      json: async () => ({ status: 'ok', timestamp: new Date().toISOString() }),
    });

    render(<App />);

    // Theme toggle should be rendered as part of the app
    const themeButton = screen.queryByRole('button');
    expect(themeButton).toBeInTheDocument();
  });

  it('should render device list section', async () => {
    (global.fetch as any).mockResolvedValue({
      json: async () => ({ status: 'ok', timestamp: new Date().toISOString() }),
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('device-list')).toBeInTheDocument();
    });
  });

  it('should render permission list section', async () => {
    (global.fetch as any).mockResolvedValue({
      json: async () => ({ status: 'ok', timestamp: new Date().toISOString() }),
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('permission-list')).toBeInTheDocument();
    });
  });
});
