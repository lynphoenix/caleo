export interface AppConfig {
  API_URL: string;
  WS_URL: string;
  APP_NAME: string;
  APP_VERSION: string;
}

const config: AppConfig = {
  API_URL: import.meta.env.VITE_API_URL || 'http://localhost:3001',
  WS_URL: import.meta.env.VITE_WS_URL || 'http://localhost:3001',
  APP_NAME: import.meta.env.VITE_APP_NAME || 'Caleo',
  APP_VERSION: import.meta.env.VITE_APP_VERSION || '1.0.0',
};

// Validation warnings for development
if (import.meta.env.DEV) {
  if (config.API_URL !== 'http://localhost:3001') {
    console.warn(
      `⚠️  Warning: API_URL is ${config.API_URL}, expected http://localhost:3001 in development`
    );
  }

  if (config.API_URL.includes(':9876')) {
    console.error('❌ CRITICAL: API_URL contains port 9876 - this is incorrect!');
  }

  if (config.WS_URL !== 'http://localhost:3001') {
    console.warn(
      `⚠️  Warning: WS_URL is ${config.WS_URL}, expected http://localhost:3001 in development`
    );
  }
}

export default config;
