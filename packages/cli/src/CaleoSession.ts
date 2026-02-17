/**
 * CaleoSession - Manages a Claude Code session with remote monitoring
 */

import * as pty from 'node-pty';
import { io, Socket } from 'socket.io-client';
import * as os from 'os';
import * as path from 'path';
import * as fs from 'fs';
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
  private isPaused: boolean = false;
  private pendingPermission: string | null = null;
  private outputBuffer: string[] = [];
  private logStream: fs.WriteStream | null = null;
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 10;

  constructor(options: CaleoSessionOptions) {
    this.options = options;
    this.setupLogging();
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

    console.log(chalk.yellow('Closing log stream...'));
    if (this.logStream) {
      this.log('Session stopped');
      this.logStream.end();
      this.logStream = null;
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

    const data = (await response.json()) as { device: Device };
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
        Authorization: `Bearer ${this.options.authToken}`,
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

    const data = (await response.json()) as { session: Session };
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
        Authorization: `Bearer ${this.options.authToken}`,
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
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        reconnectionAttempts: this.maxReconnectAttempts,
      });

      this.socket.on('connect', () => {
        console.log(chalk.gray('Socket.io connected'));
        this.log('Socket connected');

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
        this.log(`Socket connection error: ${error.message}`);
        reject(error);
      });

      this.socket.on('device:authenticated', (data) => {
        console.log(chalk.gray('Device authenticated via Socket.io'));
        this.log('Device authenticated');
      });

      this.socket.on('disconnect', () => {
        console.log(chalk.gray('Socket.io disconnected'));
        this.log('Socket disconnected');
      });

      // Setup permission handlers
      this.setupPermissionHandlers();

      // Setup automatic reconnection
      this.setupReconnection();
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

      // Log output
      this.log(`PTY output: ${data.replace(/\r?\n/g, '\\n')}`);

      // Detect permission prompts
      if (this.detectPermissionPrompt(data)) {
        this.requestPermission(data.trim());
      }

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
        if (this.isPaused) {
          // Buffer input while paused
          this.outputBuffer.push(data.toString());
        } else {
          // Forward immediately when not paused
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
      }
    });
  }

  /**
   * Detect if output contains a permission prompt from Claude Code
   */
  private detectPermissionPrompt(output: string): boolean {
    const permissionPatterns = [
      /proceed with (.*?)\?/i,
      /approve (.*?)\?/i,
      /allow (.*?)\?/i,
      /permission.*?\(y\/n\)/i,
      /continue.*?\(y\/n\)/i,
      /are you sure.*?\?/i,
      /confirm (.*?)\?/i,
    ];

    return permissionPatterns.some((pattern) => pattern.test(output));
  }

  /**
   * Pause PTY process to wait for permission response
   */
  private pausePTY(): void {
    if (!this.isPaused) {
      this.isPaused = true;
      console.log(chalk.yellow('\n⏸️  Paused - Waiting for permission approval...\n'));
      this.log('PTY paused for permission');
    }
  }

  /**
   * Resume PTY process after permission response
   */
  private resumePTY(): void {
    if (this.isPaused) {
      this.isPaused = false;
      console.log(chalk.green('\n▶️  Resumed\n'));
      this.log('PTY resumed');

      // Flush any buffered output
      if (this.outputBuffer.length > 0) {
        this.outputBuffer.forEach((data) => {
          if (this.ptyProcess) {
            this.ptyProcess.write(data);
          }
        });
        this.outputBuffer = [];
      }
    }
  }

  /**
   * Setup permission response handlers from web app
   */
  private setupPermissionHandlers(): void {
    if (!this.socket) {
      return;
    }

    this.socket.on('permission:response', ({ permissionId, approved }) => {
      this.log(`Permission response received: ${approved ? 'approved' : 'rejected'}`);

      if (this.isPaused && this.ptyProcess) {
        // Forward response to Claude Code
        const response = approved ? 'y\r' : 'n\r';
        this.ptyProcess.write(response);

        console.log(
          chalk.cyan(`\n📱 Permission ${approved ? 'approved' : 'rejected'} from web app\n`)
        );

        // Resume PTY
        this.resumePTY();
        this.pendingPermission = null;
      }
    });
  }

  /**
   * Send permission request to web app
   */
  private async requestPermission(prompt: string): Promise<void> {
    if (!this.socket || !this.session) {
      return;
    }

    // Pause PTY
    this.pausePTY();
    this.pendingPermission = prompt;

    // Send permission request to backend
    try {
      const response = await fetch(`${this.options.apiUrl}/api/permissions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.options.authToken}`,
        },
        body: JSON.stringify({
          sessionId: this.session.id,
          action: 'claude_code_permission',
          prompt: prompt,
          timeout: 60000, // 60 seconds
        }),
      });

      if (!response.ok) {
        console.error(chalk.red('Failed to create permission request'));
        this.resumePTY();
      } else {
        const data = (await response.json()) as { permission: { id: string } };
        console.log(
          chalk.cyan(`\n📱 Permission request sent to web app (ID: ${data.permission.id})\n`)
        );
      }
    } catch (error) {
      console.error(chalk.red('Error creating permission request:'), error);
      this.resumePTY();
    }
  }

  /**
   * Setup automatic reconnection on disconnect
   */
  private setupReconnection(): void {
    if (!this.socket) {
      return;
    }

    this.socket.on('disconnect', (reason) => {
      console.log(chalk.yellow(`Socket.io disconnected: ${reason}`));
      this.log(`Socket disconnected: ${reason}`);

      if (this.isRunning && this.reconnectAttempts < this.maxReconnectAttempts) {
        this.reconnectAttempts++;
        console.log(
          chalk.yellow(
            `Attempting to reconnect... (${this.reconnectAttempts}/${this.maxReconnectAttempts})`
          )
        );

        setTimeout(() => {
          if (this.isRunning) {
            this.connectSocket().catch((error) => {
              console.error(chalk.red('Reconnection failed:'), error);
            });
          }
        }, 5000);
      } else if (this.reconnectAttempts >= this.maxReconnectAttempts) {
        console.error(chalk.red('Max reconnection attempts reached. Please restart the session.'));
        this.log('Max reconnection attempts reached');
      }
    });

    this.socket.on('connect', () => {
      if (this.reconnectAttempts > 0) {
        console.log(chalk.green('✅ Reconnected successfully!'));
        this.log('Reconnected successfully');
        this.reconnectAttempts = 0;
      }
    });
  }

  /**
   * Setup file logging for debugging
   */
  private setupLogging(): void {
    const logDir = path.join(os.tmpdir(), 'caleo-logs');

    // Create log directory if it doesn't exist
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }

    const logPath = path.join(logDir, `caleo-${Date.now()}.log`);
    this.logStream = fs.createWriteStream(logPath, { flags: 'a' });

    console.log(chalk.gray(`📝 Logging to: ${logPath}`));
    this.log('Session started');
  }

  /**
   * Write log entry
   */
  private log(message: string): void {
    if (this.logStream) {
      const timestamp = new Date().toISOString();
      this.logStream.write(`[${timestamp}] ${message}\n`);
    }
  }
}
