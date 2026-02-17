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
function validateConfig(cfg: Config): void {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Development-specific checks
  if (cfg.NODE_ENV === 'development') {
    if (cfg.PORT !== 3001) {
      warnings.push(`PORT is ${cfg.PORT}, expected 3001 in development`);
    }
    if (!cfg.CORS_ORIGIN.includes('http://localhost:8085')) {
      warnings.push(
        `CORS_ORIGIN is ${cfg.CORS_ORIGIN}, should include http://localhost:8085 in development`
      );
    }
  }

  // Production-specific checks
  if (cfg.NODE_ENV === 'production') {
    if (cfg.JWT_SECRET === 'your-secret-key-change-this-in-production') {
      errors.push('JWT_SECRET must be changed in production! Do not use the default value.');
    }
    if (cfg.JWT_SECRET.length < 32) {
      errors.push('JWT_SECRET must be at least 32 characters long in production');
    }
    if (!cfg.DATABASE_URL || cfg.DATABASE_URL === 'file:./dev.db') {
      errors.push('DATABASE_URL must be set to a production database in production');
    }
  }

  // General checks (all environments)
  if (!cfg.PORT || cfg.PORT < 1024 || cfg.PORT > 65535) {
    errors.push(`Invalid PORT: ${cfg.PORT}. Must be between 1024 and 65535`);
  }

  if (!cfg.DATABASE_URL) {
    errors.push('DATABASE_URL is required');
  }

  if (!cfg.JWT_SECRET || cfg.JWT_SECRET.length < 16) {
    errors.push('JWT_SECRET must be at least 16 characters long');
  }

  // Log warnings
  if (warnings.length > 0) {
    console.warn('\n⚠️  Configuration Warnings:');
    warnings.forEach((w) => console.warn(`  - ${w}`));
    console.warn('');
  }

  // Throw on errors
  if (errors.length > 0) {
    console.error('\n❌ Configuration Errors:');
    errors.forEach((e) => console.error(`  - ${e}`));
    console.error('');
    throw new Error(
      'Configuration validation failed. Fix the errors above before starting the server.'
    );
  }

  // Success message
  if (warnings.length === 0 && errors.length === 0) {
    console.log('✅ Configuration validated successfully');
  }
}

// Run validation
validateConfig(config);

export default config;
