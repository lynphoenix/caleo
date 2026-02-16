import dotenv from 'dotenv';

dotenv.config();

export interface Config {
  PORT: number;
  NODE_ENV: string;
  DATABASE_URL: string;
  REDIS_URL: string;
  JWT_SECRET: string;
  JWT_EXPIRES_IN: string;
  CORS_ORIGIN: string;
  SOCKET_IO_PATH: string;
}

const config: Config = {
  PORT: parseInt(process.env.PORT || '3001', 10),
  NODE_ENV: process.env.NODE_ENV || 'development',
  DATABASE_URL: process.env.DATABASE_URL || 'file:./dev.db',
  REDIS_URL: process.env.REDIS_URL || 'redis://localhost:6379',
  JWT_SECRET: process.env.JWT_SECRET || 'your-secret-key-change-this-in-production',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:8085',
  SOCKET_IO_PATH: process.env.SOCKET_IO_PATH || '/socket.io',
};

// Validation: Ensure critical configs are set
if (config.PORT !== 3001 && process.env.NODE_ENV === 'development') {
  console.warn(`⚠️  Warning: PORT is ${config.PORT}, expected 3001 in development`);
}

if (!config.CORS_ORIGIN.includes('http://localhost:8085') && process.env.NODE_ENV === 'development') {
  console.warn(`⚠️  Warning: CORS_ORIGIN is ${config.CORS_ORIGIN}, should include http://localhost:8085 in development`);
}

export default config;
