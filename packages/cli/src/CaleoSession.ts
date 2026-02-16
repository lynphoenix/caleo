/**
 * CaleoSession - Manages a Claude Code session with remote monitoring
 */

import * as pty from 'node-pty';
import { io, Socket } from 'socket.io-client';
import * as os from 'os';
import * as path from 'path';
import chalk from 'chalk';

export interface CaleoSessionOptions {
  workingDirectory: string;
  title: string;
  apiUrl: string;
  authToken: string;
  hostname: string;
  platform: string;
}

export interface Device {
  id: string;
  hostname: string;
  platform: string;
  status: string;
}

export interface Session {
  id: string;
  deviceId: string;
  title: string;
  workingDirectory: string;
  status: string;
}

export class CaleoSession {
  private options: CaleoSessionOptions;
  private ptyProcess: pty.IPty | null = null;
  private socket: Socket | null = null;
  private device: Device | null = null;
  private session: Session | null = null;
  private isRunning: boolean = false;

  constructor(options: CaleoSessionOptions) {
    this.options = options;
  }

  /**
   * Start the session
   */
  async start(): Promise<void> {
    console.log(chalk.cyan('📡 Connecting to Caleo backend...'));

    try {
      // Step 1: Register device
      this.device = await this.registerDevice();
      console.log(chalk.green(`✅ Device registered: ${this.device.hostname} (${this.device.id})`));

      // Step 2: Create session
      this.session = await this.createSession();
      console.log(chalk.green(`✅ Session created: ${this.session.title} (${this.session.id})`));

      // Step 3: Connect to Socket.io for real-time updates
      await this.connectSocket();
      console.log(chalk.green('✅ Real-time connection established'));

      // Step 4: Start Claude Code PTY
      await this.startClaudeCode();
      console.log(chalk.green('✅ Claude Code started'));
      console.log(chalk.cyan('\n📱 Session is now visible in the web app!\n'));

      this.isRunning = true;

    } catch (error) {
      console.error(chalk.red('❌ Failed to start session:'), error);
      throw error;
    }
  }

  /**
   * Stop the session
   */
  async stop(): Promise<void> {
    this.isRunning = false;

    console.log(chalk.yellow('Stopping PTY process...'));
    if (this.ptyProcess) {
      this.ptyProcess.kill();
      this.ptyProcess = null;
    }

    console.log(chalk.yellow('Disconnecting socket...'));
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }

    // Update session status to stopped
    if (this.session) {
      try {
        await this.updateSessionStatus('stopped');
        console.log(chalk.green('✅ Session stopped'));
      } catch (error) {
        console.error(chalk.red('Failed to update session status:'), error);
      }
    }
  }

  /**
   * Register device with backend
   */
  private async registerDevice(): Promise<Device> {
    const response = await fetch(`${this.options.apiUrl}/api/devices/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        authToken: this.options.authToken,
        hostname: this.options.hostname,
        platform: this.options.platform,
        type: 'desktop',
      }),
    });

    if (!response.ok) {
      throw new Error(`Device registration failed: ${response.statusText}`);
    }

    const data = await response.json() as { device: Device };
    return data.device;
  }

  /**
   * Create session on backend
   */
  private async createSession(): Promise<Session> {
    if (!this.device) {
      throw new Error('Device not registered');
    }

    const response = await fetch(`${this.options.apiUrl}/api/sessions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.options.authToken}`,
      },
      body: JSON.stringify({
        deviceId: this.device.id,
        title: this.options.title,
        workingDirectory: this.options.workingDirectory,
      }),
    });

    if (!response.ok) {
      throw new Error(`Session creation failed: ${response.statusText}`);
    }

    const data = await response.json() as { session: Session };
    return data.session;
  }

  /**
   * Update session status
   */
  private async updateSessionStatus(status: string): Promise<void> {
    if (!this.session) {
      return;
    }

    const response = await fetch(`${this.options.apiUrl}/api/sessions/${this.session.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.options.authToken}`,
      },
      body: JSON.stringify({ status }),
    });

    if (!response.ok) {
      throw new Error(`Session update failed: ${response.statusText}`);
    }
  }

  /**
   * Connect to Socket.io for real-time communication
   */
  private async connectSocket(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.socket = io(this.options.apiUrl, {
        auth: {
          token: this.options.authToken,
        },
      });

      this.socket.on('connect', () => {
        console.log(chalk.gray('Socket.io connected'));

        // Authenticate device
        if (this.device) {
          this.socket?.emit('device:auth', {
            authToken: this.options.authToken,
            deviceId: this.device.id,
          });
        }

        resolve();
      });

      this.socket.on('connect_error', (error) => {
        console.error(chalk.red('Socket.io connection error:'), error);
        reject(error);
      });

      this.socket.on('device:authenticated', (data) => {
        console.log(chalk.gray('Device authenticated via Socket.io'));
      });

      this.socket.on('disconnect', () => {
        console.log(chalk.gray('Socket.io disconnected'));
      });
    });
  }

  /**
   * Start Claude Code in a PTY
   */
  private async startClaudeCode(): Promise<void> {
    const shell = os.platform() === 'win32' ? 'powershell.exe' : 'bash';

    // Start PTY with Claude Code
    this.ptyProcess = pty.spawn(shell, [], {
      name: 'xterm-color',
      cols: 80,
      rows: 30,
      cwd: this.options.workingDirectory,
      env: process.env as any,
    });

    // Send Claude Code start command
    // Note: Assuming 'claude' is the command to start Claude Code
    // Adjust based on actual Claude Code CLI
    this.ptyProcess.write('claude\r');

    // Stream output to web app via Socket.io
    this.ptyProcess.onData((data) => {
      // Write to stdout so user sees output
      process.stdout.write(data);

      // Send to web app via Socket.io
      if (this.socket && this.session) {
        this.socket.emit('message:stream', {
          sessionId: this.session.id,
          role: 'assistant',
          content: data,
          timestamp: new Date().toISOString(),
        });
      }
    });

    // Handle PTY exit
    this.ptyProcess.onExit(({ exitCode, signal }) => {
      console.log(chalk.yellow(`\n\nClaude Code exited (code: ${exitCode}, signal: ${signal})`));
      if (this.isRunning) {
        this.stop();
      }
    });

    // Forward stdin to PTY
    process.stdin.setRawMode(true);
    process.stdin.on('data', (data) => {
      if (this.ptyProcess) {
        this.ptyProcess.write(data.toString());

        // Also send user input to web app
        if (this.socket && this.session) {
          this.socket.emit('message:stream', {
            sessionId: this.session.id,
            role: 'user',
            content: data.toString(),
            timestamp: new Date().toISOString(),
          });
        }
      }
    });
  }
}
