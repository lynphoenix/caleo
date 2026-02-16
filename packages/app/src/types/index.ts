export interface Device {
  id: string;
  userId: string;
  hostname: string;
  platform: string;
  type?: string;
  status: 'online' | 'offline' | 'idle';
  lastSeenAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface Session {
  id: string;
  deviceId: string;
  title: string;
  status: 'active' | 'paused' | 'stopped';
  workingDirectory: string;
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  id: string;
  sessionId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  createdAt: string;
}

export interface Permission {
  id: string;
  sessionId: string;
  action: string;
  prompt: string;
  status: 'pending' | 'approved' | 'denied' | 'timeout';
  approved?: boolean;
  respondedAt?: string;
  timeout: number;
  createdAt: string;
}
