import { io, Socket } from 'socket.io-client';
import config from '../config';
import type { Device, Session, Message, Permission } from '../types';

type EventCallback<T = any> = (data: T) => void;

class SocketService {
  private socket: Socket | null = null;
  private connected = false;

  connect(authToken?: string): void {
    if (this.socket?.connected) {
      console.log('Socket already connected');
      return;
    }

    this.socket = io(config.WS_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: Infinity,
    });

    this.socket.on('connect', () => {
      console.log('✅ Socket.io connected');
      this.connected = true;

      // Authenticate if token provided
      if (authToken) {
        this.emit('device:auth', { authToken });
      }
    });

    this.socket.on('disconnect', (reason) => {
      console.log('❌ Socket.io disconnected:', reason);
      this.connected = false;
    });

    this.socket.on('connect_error', (error) => {
      console.error('Socket.io connection error:', error);
    });
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.connected = false;
    }
  }

  isConnected(): boolean {
    return this.connected && this.socket?.connected === true;
  }

  emit(event: string, data?: any): void {
    if (!this.socket) {
      console.error('Socket not initialized');
      return;
    }
    this.socket.emit(event, data);
  }

  on(event: string, callback: EventCallback): void {
    if (!this.socket) {
      console.error('Socket not initialized');
      return;
    }
    this.socket.on(event, callback);
  }

  off(event: string, callback?: EventCallback): void {
    if (!this.socket) {
      return;
    }
    if (callback) {
      this.socket.off(event, callback);
    } else {
      this.socket.off(event);
    }
  }

  // Device events
  onDeviceRegistered(callback: EventCallback<{ device: Device }>): void {
    this.on('device:registered', callback);
  }

  onDeviceStatusChanged(callback: EventCallback<{ device: Device }>): void {
    this.on('device:status', callback);
  }

  // Session events
  onSessionCreated(callback: EventCallback<{ session: Session }>): void {
    this.on('session:created', callback);
  }

  onSessionStatusChanged(callback: EventCallback<{ session: Session }>): void {
    this.on('session:status', callback);
  }

  // Subscribe to session updates (required to receive message:received events)
  subscribeToSession(
    sessionId: string,
    callback?: (result: { success: boolean; error?: string }) => void
  ): void {
    if (!this.socket) {
      console.error('Socket not initialized');
      if (callback) callback({ success: false, error: 'Socket not initialized' });
      return;
    }
    console.log(`📡 Subscribing to session: ${sessionId}`);
    this.socket.emit('session:subscribe', { sessionId }, (response: any) => {
      if (response?.success) {
        console.log(`✅ Successfully subscribed to session: ${sessionId}`);
      } else {
        console.error(`❌ Failed to subscribe to session: ${sessionId}`, response);
      }
      if (callback) callback(response);
    });
  }

  // Unsubscribe from session updates
  unsubscribeFromSession(
    sessionId: string,
    callback?: (result: { success: boolean }) => void
  ): void {
    if (!this.socket) {
      return;
    }
    console.log(`🔌 Unsubscribing from session: ${sessionId}`);
    this.socket.emit('session:unsubscribe', { sessionId }, callback);
  }

  // Message events
  onMessageReceived(callback: EventCallback<{ message: Message }>): void {
    this.on('message:received', callback);
  }

  onMessageStream(callback: EventCallback<{ sessionId: string; chunk: string }>): void {
    this.on('message:stream', callback);
  }

  // Permission events
  onPermissionRequest(callback: EventCallback<{ permission: Permission }>): void {
    this.on('permission:created', callback);
  }

  onPermissionResponse(callback: EventCallback<{ permission: Permission }>): void {
    this.on('permission:updated', callback);
  }
}

export default new SocketService();
