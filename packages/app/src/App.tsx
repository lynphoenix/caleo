import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useNavigate } from 'react-router-dom';
import config from './config';
import DeviceList from './components/DeviceList';
import DeviceDetail from './components/DeviceDetail';
import SessionDetail from './components/SessionDetail';
import PermissionList from './components/PermissionList';
import ThemeToggle from './components/ThemeToggle';
import { ThemeProvider } from './contexts/ThemeContext';
import type { Device } from './types';

function HomePage() {
  const [apiHealth, setApiHealth] = useState<{ status: string; timestamp: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    // Check backend API health
    const checkHealth = async () => {
      try {
        const response = await fetch(`${config.API_URL}/health`);
        const data = await response.json();
        setApiHealth(data);
        setError(null);
      } catch (err) {
        setError('Failed to connect to backend API');
        console.error('Health check failed:', err);
      }
    };

    checkHealth();
    const interval = setInterval(checkHealth, 5000);

    return () => clearInterval(interval);
  }, []);

  const handleDeviceClick = (device: Device) => {
    navigate(`/devices/${device.id}`);
  };

  return (
    <main>
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-lg mb-6 border border-gray-200 dark:border-gray-700">
        <h2 className="text-2xl font-semibold mb-4 text-gray-900 dark:text-white">System Status</h2>

        {error ? (
          <div className="bg-red-50 dark:bg-red-900/50 border border-red-300 dark:border-red-500 rounded p-4">
            <p className="text-red-800 dark:text-red-200">❌ {error}</p>
            <p className="text-sm text-red-700 dark:text-red-300 mt-2">
              Make sure the backend is running on port 3001
            </p>
          </div>
        ) : apiHealth ? (
          <div className="bg-green-50 dark:bg-green-900/50 border border-green-300 dark:border-green-500 rounded p-4">
            <p className="text-green-800 dark:text-green-200">✅ Backend API: {apiHealth.status}</p>
            <p className="text-sm text-green-700 dark:text-green-300 mt-1">
              Last checked: {new Date(apiHealth.timestamp).toLocaleTimeString()}
            </p>
          </div>
        ) : (
          <div className="bg-blue-50 dark:bg-blue-900/50 border border-blue-300 dark:border-blue-500 rounded p-4">
            <p className="text-blue-800 dark:text-blue-200">⏳ Checking backend connection...</p>
          </div>
        )}
      </div>

      {/* Device List Section */}
      <div className="mb-8">
        <DeviceList onDeviceClick={handleDeviceClick} />
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-lg border border-gray-200 dark:border-gray-700">
        <h2 className="text-2xl font-semibold mb-4 text-gray-900 dark:text-white">
          Getting Started
        </h2>
        <div className="space-y-4">
          <div>
            <h3 className="text-lg font-medium text-primary-600 dark:text-primary-400 mb-2">
              1. Backend Setup
            </h3>
            <p className="text-gray-700 dark:text-gray-300">
              The backend API is running on{' '}
              <code className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded text-gray-900 dark:text-gray-100">
                http://localhost:3001
              </code>
            </p>
          </div>

          <div>
            <h3 className="text-lg font-medium text-primary-600 dark:text-primary-400 mb-2">
              2. Device Registration
            </h3>
            <p className="text-gray-700 dark:text-gray-300">
              Install and run the CLI wrapper to register your device and start managing Claude Code
              sessions.
            </p>
          </div>

          <div>
            <h3 className="text-lg font-medium text-primary-600 dark:text-primary-400 mb-2">
              3. Monitor Sessions
            </h3>
            <p className="text-gray-700 dark:text-gray-300">
              View real-time session output, approve permissions, and control Claude Code from
              anywhere.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-8 text-center text-gray-500 dark:text-gray-500">
        <p>Caleo v1.0.0 - Under Active Development</p>
        <p className="text-sm mt-2">
          Built with Claude Code&apos;s autonomous development capabilities
        </p>
      </div>
    </main>
  );
}

function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <div className="min-h-screen bg-slate-50 dark:bg-gray-900 text-gray-900 dark:text-white transition-colors duration-200">
          {/* Global Permission List (floating) */}
          <PermissionList />

          <div className="container mx-auto px-4 py-8">
            <header className="mb-12 flex items-center justify-between">
              <div>
                <h1 className="text-4xl font-bold mb-2">Caleo</h1>
                <p className="text-gray-600 dark:text-gray-400">
                  Multi-Device Claude Code Remote Management System
                </p>
              </div>
              <ThemeToggle />
            </header>

            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/devices/:deviceId" element={<DeviceDetail />} />
              <Route path="/sessions/:sessionId" element={<SessionDetail />} />
            </Routes>
          </div>
        </div>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
