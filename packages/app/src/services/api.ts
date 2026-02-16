import config from '../config';
import type { Device, Session, Message, Permission } from '../types';

const API_BASE = config.API_URL;

class ApiService {
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    try {
      const response = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
      });

      if (!response.ok) {
        // Try to get error message from response body
        let errorMessage = response.statusText;
        try {
          const errorData = await response.json();
          if (errorData.message || errorData.error) {
            errorMessage = errorData.message || errorData.error;
          }
        } catch {
          // If parsing fails, use status text
        }

        throw new Error(errorMessage);
      }

      return response.json();
    } catch (error) {
      // Handle network errors
      if (error instanceof TypeError && error.message.includes('fetch')) {
        throw new Error('Unable to connect to server. Please check your connection.');
      }
      // Re-throw other errors
      throw error;
    }
  }

  // Device APIs
  async getDevices(): Promise<{ devices: Device[] }> {
    return this.request('/api/devices');
  }

  async getDevice(id: string): Promise<{ device: Device }> {
    return this.request(`/api/devices/${id}`);
  }

  async registerDevice(data: {
    authToken: string;
    hostname: string;
    platform: string;
    type?: string;
  }): Promise<{ device: Device }> {
    return this.request('/api/devices/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateDeviceStatus(
    id: string,
    status: Device['status']
  ): Promise<{ device: Device }> {
    return this.request(`/api/devices/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }

  // Session APIs
  async getSessions(deviceId?: string): Promise<{ sessions: Session[]; total: number }> {
    const query = deviceId ? `?deviceId=${deviceId}` : '';
    return this.request(`/api/sessions${query}`);
  }

  async getSession(id: string): Promise<{ session: Session }> {
    return this.request(`/api/sessions/${id}`);
  }

  async createSession(data: {
    deviceId: string;
    title: string;
    workingDirectory: string;
  }): Promise<{ session: Session }> {
    return this.request('/api/sessions', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateSession(
    id: string,
    data: Partial<Pick<Session, 'status' | 'title'>>
  ): Promise<{ session: Session }> {
    return this.request(`/api/sessions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async deleteSession(id: string): Promise<void> {
    return this.request(`/api/sessions/${id}`, {
      method: 'DELETE',
    });
  }

  // Message APIs
  async getMessages(
    sessionId: string,
    options: { limit?: number; offset?: number } = {}
  ): Promise<{ messages: Message[]; total: number }> {
    const { limit = 50, offset = 0 } = options;
    return this.request(
      `/api/sessions/${sessionId}/messages?limit=${limit}&offset=${offset}`
    );
  }

  async createMessage(data: {
    sessionId: string;
    role: Message['role'];
    content: string;
    timestamp: string;
  }): Promise<{ message: Message }> {
    return this.request(`/api/sessions/${data.sessionId}/messages`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Permission APIs
  async getPermissions(
    sessionId?: string,
    status?: Permission['status']
  ): Promise<{ permissions: Permission[] }> {
    const params = new URLSearchParams();
    if (sessionId) params.append('sessionId', sessionId);
    if (status) params.append('status', status);
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/api/permissions${query}`);
  }

  async respondToPermission(
    id: string,
    approved: boolean
  ): Promise<{ permission: Permission }> {
    return this.request(`/api/permissions/${id}/respond`, {
      method: 'POST',
      body: JSON.stringify({ approved, respondedAt: new Date().toISOString() }),
    });
  }

  // Health check
  async healthCheck(): Promise<{ status: string; timestamp: string }> {
    return this.request('/health');
  }

  // Get API base URL
  getApiUrl(): string {
    return API_BASE;
  }
}

export default new ApiService();
