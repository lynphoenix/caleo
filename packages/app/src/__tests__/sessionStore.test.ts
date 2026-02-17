import { describe, it, expect, beforeEach } from 'vitest';
import { useSessionStore } from '../stores/sessionStore';
import type { Session, Message } from '../types';

describe('sessionStore', () => {
  beforeEach(() => {
    // Reset store to initial state before each test
    useSessionStore.setState({
      sessions: [],
      currentSession: null,
      messages: {},
      streamingMessage: '',
      loading: false,
      error: null,
    });
  });

  describe('initial state', () => {
    it('should have empty sessions array', () => {
      const state = useSessionStore.getState();
      expect(state.sessions).toEqual([]);
    });

    it('should have null currentSession', () => {
      const state = useSessionStore.getState();
      expect(state.currentSession).toBeNull();
    });

    it('should have empty messages object', () => {
      const state = useSessionStore.getState();
      expect(state.messages).toEqual({});
    });

    it('should have empty streamingMessage', () => {
      const state = useSessionStore.getState();
      expect(state.streamingMessage).toBe('');
    });

    it('should have loading false', () => {
      const state = useSessionStore.getState();
      expect(state.loading).toBe(false);
    });

    it('should have null error', () => {
      const state = useSessionStore.getState();
      expect(state.error).toBeNull();
    });
  });

  describe('setSessions', () => {
    it('should set sessions array', () => {
      const mockSessions: Session[] = [
        {
          id: 'session-1',
          deviceId: 'device-1',
          status: 'active',
          createdAt: new Date().toISOString(),
          lastActivity: new Date().toISOString(),
        },
        {
          id: 'session-2',
          deviceId: 'device-2',
          status: 'idle',
          createdAt: new Date().toISOString(),
          lastActivity: new Date().toISOString(),
        },
      ];

      useSessionStore.getState().setSessions(mockSessions);

      const state = useSessionStore.getState();
      expect(state.sessions).toEqual(mockSessions);
      expect(state.sessions).toHaveLength(2);
    });

    it('should replace existing sessions', () => {
      const initialSessions: Session[] = [
        {
          id: 'session-1',
          deviceId: 'device-1',
          status: 'active',
          createdAt: new Date().toISOString(),
          lastActivity: new Date().toISOString(),
        },
      ];

      const newSessions: Session[] = [
        {
          id: 'session-2',
          deviceId: 'device-2',
          status: 'idle',
          createdAt: new Date().toISOString(),
          lastActivity: new Date().toISOString(),
        },
      ];

      useSessionStore.getState().setSessions(initialSessions);
      useSessionStore.getState().setSessions(newSessions);

      const state = useSessionStore.getState();
      expect(state.sessions).toEqual(newSessions);
      expect(state.sessions).toHaveLength(1);
    });
  });

  describe('setCurrentSession', () => {
    it('should set current session', () => {
      const mockSession: Session = {
        id: 'session-1',
        deviceId: 'device-1',
        status: 'active',
        createdAt: new Date().toISOString(),
        lastActivity: new Date().toISOString(),
      };

      useSessionStore.getState().setCurrentSession(mockSession);

      const state = useSessionStore.getState();
      expect(state.currentSession).toEqual(mockSession);
    });

    it('should set current session to null', () => {
      const mockSession: Session = {
        id: 'session-1',
        deviceId: 'device-1',
        status: 'active',
        createdAt: new Date().toISOString(),
        lastActivity: new Date().toISOString(),
      };

      useSessionStore.getState().setCurrentSession(mockSession);
      useSessionStore.getState().setCurrentSession(null);

      const state = useSessionStore.getState();
      expect(state.currentSession).toBeNull();
    });
  });

  describe('addSession', () => {
    it('should add a session to empty array', () => {
      const mockSession: Session = {
        id: 'session-1',
        deviceId: 'device-1',
        status: 'active',
        createdAt: new Date().toISOString(),
        lastActivity: new Date().toISOString(),
      };

      useSessionStore.getState().addSession(mockSession);

      const state = useSessionStore.getState();
      expect(state.sessions).toHaveLength(1);
      expect(state.sessions[0]).toEqual(mockSession);
    });

    it('should add multiple sessions', () => {
      const session1: Session = {
        id: 'session-1',
        deviceId: 'device-1',
        status: 'active',
        createdAt: new Date().toISOString(),
        lastActivity: new Date().toISOString(),
      };

      const session2: Session = {
        id: 'session-2',
        deviceId: 'device-2',
        status: 'idle',
        createdAt: new Date().toISOString(),
        lastActivity: new Date().toISOString(),
      };

      useSessionStore.getState().addSession(session1);
      useSessionStore.getState().addSession(session2);

      const state = useSessionStore.getState();
      expect(state.sessions).toHaveLength(2);
      expect(state.sessions).toEqual([session1, session2]);
    });

    it('should maintain immutability when adding session', () => {
      const session1: Session = {
        id: 'session-1',
        deviceId: 'device-1',
        status: 'active',
        createdAt: new Date().toISOString(),
        lastActivity: new Date().toISOString(),
      };

      useSessionStore.getState().addSession(session1);
      const sessionsBeforeAdd = useSessionStore.getState().sessions;

      const session2: Session = {
        id: 'session-2',
        deviceId: 'device-2',
        status: 'idle',
        createdAt: new Date().toISOString(),
        lastActivity: new Date().toISOString(),
      };

      useSessionStore.getState().addSession(session2);
      const sessionsAfterAdd = useSessionStore.getState().sessions;

      expect(sessionsBeforeAdd).not.toBe(sessionsAfterAdd);
      expect(sessionsBeforeAdd).toHaveLength(1);
      expect(sessionsAfterAdd).toHaveLength(2);
    });
  });

  describe('updateSession', () => {
    it('should update session by id', () => {
      const mockSession: Session = {
        id: 'session-1',
        deviceId: 'device-1',
        status: 'active',
        createdAt: new Date().toISOString(),
        lastActivity: new Date().toISOString(),
      };

      useSessionStore.getState().addSession(mockSession);
      useSessionStore.getState().updateSession('session-1', { status: 'idle' });

      const state = useSessionStore.getState();
      expect(state.sessions[0].status).toBe('idle');
      expect(state.sessions[0].id).toBe('session-1');
    });

    it('should update currentSession if it matches the id', () => {
      const mockSession: Session = {
        id: 'session-1',
        deviceId: 'device-1',
        status: 'active',
        createdAt: new Date().toISOString(),
        lastActivity: new Date().toISOString(),
      };

      useSessionStore.getState().addSession(mockSession);
      useSessionStore.getState().setCurrentSession(mockSession);
      useSessionStore.getState().updateSession('session-1', { status: 'idle' });

      const state = useSessionStore.getState();
      expect(state.currentSession?.status).toBe('idle');
    });

    it('should not update currentSession if id does not match', () => {
      const session1: Session = {
        id: 'session-1',
        deviceId: 'device-1',
        status: 'active',
        createdAt: new Date().toISOString(),
        lastActivity: new Date().toISOString(),
      };

      const session2: Session = {
        id: 'session-2',
        deviceId: 'device-2',
        status: 'active',
        createdAt: new Date().toISOString(),
        lastActivity: new Date().toISOString(),
      };

      useSessionStore.getState().addSession(session1);
      useSessionStore.getState().addSession(session2);
      useSessionStore.getState().setCurrentSession(session1);
      useSessionStore.getState().updateSession('session-2', { status: 'idle' });

      const state = useSessionStore.getState();
      expect(state.currentSession?.id).toBe('session-1');
      expect(state.currentSession?.status).toBe('active');
    });

    it('should not modify other sessions when updating one', () => {
      const session1: Session = {
        id: 'session-1',
        deviceId: 'device-1',
        status: 'active',
        createdAt: new Date().toISOString(),
        lastActivity: new Date().toISOString(),
      };

      const session2: Session = {
        id: 'session-2',
        deviceId: 'device-2',
        status: 'active',
        createdAt: new Date().toISOString(),
        lastActivity: new Date().toISOString(),
      };

      useSessionStore.getState().addSession(session1);
      useSessionStore.getState().addSession(session2);
      useSessionStore.getState().updateSession('session-1', { status: 'idle' });

      const state = useSessionStore.getState();
      expect(state.sessions[0].status).toBe('idle');
      expect(state.sessions[1].status).toBe('active');
    });
  });

  describe('removeSession', () => {
    it('should remove session by id', () => {
      const mockSession: Session = {
        id: 'session-1',
        deviceId: 'device-1',
        status: 'active',
        createdAt: new Date().toISOString(),
        lastActivity: new Date().toISOString(),
      };

      useSessionStore.getState().addSession(mockSession);
      useSessionStore.getState().removeSession('session-1');

      const state = useSessionStore.getState();
      expect(state.sessions).toHaveLength(0);
    });

    it('should remove correct session from multiple sessions', () => {
      const session1: Session = {
        id: 'session-1',
        deviceId: 'device-1',
        status: 'active',
        createdAt: new Date().toISOString(),
        lastActivity: new Date().toISOString(),
      };

      const session2: Session = {
        id: 'session-2',
        deviceId: 'device-2',
        status: 'idle',
        createdAt: new Date().toISOString(),
        lastActivity: new Date().toISOString(),
      };

      useSessionStore.getState().addSession(session1);
      useSessionStore.getState().addSession(session2);
      useSessionStore.getState().removeSession('session-1');

      const state = useSessionStore.getState();
      expect(state.sessions).toHaveLength(1);
      expect(state.sessions[0].id).toBe('session-2');
    });

    it('should clear currentSession if removed session matches', () => {
      const mockSession: Session = {
        id: 'session-1',
        deviceId: 'device-1',
        status: 'active',
        createdAt: new Date().toISOString(),
        lastActivity: new Date().toISOString(),
      };

      useSessionStore.getState().addSession(mockSession);
      useSessionStore.getState().setCurrentSession(mockSession);
      useSessionStore.getState().removeSession('session-1');

      const state = useSessionStore.getState();
      expect(state.currentSession).toBeNull();
    });

    it('should not clear currentSession if removed session does not match', () => {
      const session1: Session = {
        id: 'session-1',
        deviceId: 'device-1',
        status: 'active',
        createdAt: new Date().toISOString(),
        lastActivity: new Date().toISOString(),
      };

      const session2: Session = {
        id: 'session-2',
        deviceId: 'device-2',
        status: 'idle',
        createdAt: new Date().toISOString(),
        lastActivity: new Date().toISOString(),
      };

      useSessionStore.getState().addSession(session1);
      useSessionStore.getState().addSession(session2);
      useSessionStore.getState().setCurrentSession(session1);
      useSessionStore.getState().removeSession('session-2');

      const state = useSessionStore.getState();
      expect(state.currentSession).toEqual(session1);
    });
  });

  describe('setMessages', () => {
    it('should set messages for a session', () => {
      const messages: Message[] = [
        {
          id: 'msg-1',
          sessionId: 'session-1',
          content: 'Hello',
          role: 'user',
          timestamp: new Date().toISOString(),
        },
        {
          id: 'msg-2',
          sessionId: 'session-1',
          content: 'Hi there',
          role: 'assistant',
          timestamp: new Date().toISOString(),
        },
      ];

      useSessionStore.getState().setMessages('session-1', messages);

      const state = useSessionStore.getState();
      expect(state.messages['session-1']).toEqual(messages);
      expect(state.messages['session-1']).toHaveLength(2);
    });

    it('should replace existing messages for a session', () => {
      const initialMessages: Message[] = [
        {
          id: 'msg-1',
          sessionId: 'session-1',
          content: 'Hello',
          role: 'user',
          timestamp: new Date().toISOString(),
        },
      ];

      const newMessages: Message[] = [
        {
          id: 'msg-2',
          sessionId: 'session-1',
          content: 'New message',
          role: 'user',
          timestamp: new Date().toISOString(),
        },
      ];

      useSessionStore.getState().setMessages('session-1', initialMessages);
      useSessionStore.getState().setMessages('session-1', newMessages);

      const state = useSessionStore.getState();
      expect(state.messages['session-1']).toEqual(newMessages);
      expect(state.messages['session-1']).toHaveLength(1);
    });

    it('should handle multiple sessions independently', () => {
      const session1Messages: Message[] = [
        {
          id: 'msg-1',
          sessionId: 'session-1',
          content: 'Hello from session 1',
          role: 'user',
          timestamp: new Date().toISOString(),
        },
      ];

      const session2Messages: Message[] = [
        {
          id: 'msg-2',
          sessionId: 'session-2',
          content: 'Hello from session 2',
          role: 'user',
          timestamp: new Date().toISOString(),
        },
      ];

      useSessionStore.getState().setMessages('session-1', session1Messages);
      useSessionStore.getState().setMessages('session-2', session2Messages);

      const state = useSessionStore.getState();
      expect(state.messages['session-1']).toEqual(session1Messages);
      expect(state.messages['session-2']).toEqual(session2Messages);
    });
  });

  describe('addMessage', () => {
    it('should add message to empty session messages', () => {
      const message: Message = {
        id: 'msg-1',
        sessionId: 'session-1',
        content: 'Hello',
        role: 'user',
        timestamp: new Date().toISOString(),
      };

      useSessionStore.getState().addMessage('session-1', message);

      const state = useSessionStore.getState();
      expect(state.messages['session-1']).toHaveLength(1);
      expect(state.messages['session-1'][0]).toEqual(message);
    });

    it('should add message to existing session messages', () => {
      const message1: Message = {
        id: 'msg-1',
        sessionId: 'session-1',
        content: 'Hello',
        role: 'user',
        timestamp: new Date().toISOString(),
      };

      const message2: Message = {
        id: 'msg-2',
        sessionId: 'session-1',
        content: 'Hi there',
        role: 'assistant',
        timestamp: new Date().toISOString(),
      };

      useSessionStore.getState().addMessage('session-1', message1);
      useSessionStore.getState().addMessage('session-1', message2);

      const state = useSessionStore.getState();
      expect(state.messages['session-1']).toHaveLength(2);
      expect(state.messages['session-1']).toEqual([message1, message2]);
    });

    it('should maintain immutability when adding messages', () => {
      const message1: Message = {
        id: 'msg-1',
        sessionId: 'session-1',
        content: 'Hello',
        role: 'user',
        timestamp: new Date().toISOString(),
      };

      useSessionStore.getState().addMessage('session-1', message1);
      const messagesBeforeAdd = useSessionStore.getState().messages['session-1'];

      const message2: Message = {
        id: 'msg-2',
        sessionId: 'session-1',
        content: 'Hi there',
        role: 'assistant',
        timestamp: new Date().toISOString(),
      };

      useSessionStore.getState().addMessage('session-1', message2);
      const messagesAfterAdd = useSessionStore.getState().messages['session-1'];

      expect(messagesBeforeAdd).not.toBe(messagesAfterAdd);
      expect(messagesBeforeAdd).toHaveLength(1);
      expect(messagesAfterAdd).toHaveLength(2);
    });

    it('should not affect other sessions when adding message', () => {
      const session1Message: Message = {
        id: 'msg-1',
        sessionId: 'session-1',
        content: 'Message for session 1',
        role: 'user',
        timestamp: new Date().toISOString(),
      };

      const session2Message: Message = {
        id: 'msg-2',
        sessionId: 'session-2',
        content: 'Message for session 2',
        role: 'user',
        timestamp: new Date().toISOString(),
      };

      useSessionStore.getState().addMessage('session-1', session1Message);
      useSessionStore.getState().addMessage('session-2', session2Message);

      const state = useSessionStore.getState();
      expect(state.messages['session-1']).toHaveLength(1);
      expect(state.messages['session-2']).toHaveLength(1);
      expect(state.messages['session-1'][0].content).toBe('Message for session 1');
      expect(state.messages['session-2'][0].content).toBe('Message for session 2');
    });
  });

  describe('setStreamingMessage', () => {
    it('should set streaming message', () => {
      useSessionStore.getState().setStreamingMessage('Typing...');

      const state = useSessionStore.getState();
      expect(state.streamingMessage).toBe('Typing...');
    });

    it('should update streaming message', () => {
      useSessionStore.getState().setStreamingMessage('Loading');
      useSessionStore.getState().setStreamingMessage('Processing...');

      const state = useSessionStore.getState();
      expect(state.streamingMessage).toBe('Processing...');
    });

    it('should clear streaming message', () => {
      useSessionStore.getState().setStreamingMessage('Typing...');
      useSessionStore.getState().setStreamingMessage('');

      const state = useSessionStore.getState();
      expect(state.streamingMessage).toBe('');
    });
  });

  describe('setLoading', () => {
    it('should set loading to true', () => {
      useSessionStore.getState().setLoading(true);

      const state = useSessionStore.getState();
      expect(state.loading).toBe(true);
    });

    it('should set loading to false', () => {
      useSessionStore.getState().setLoading(true);
      useSessionStore.getState().setLoading(false);

      const state = useSessionStore.getState();
      expect(state.loading).toBe(false);
    });
  });

  describe('setError', () => {
    it('should set error message', () => {
      useSessionStore.getState().setError('Something went wrong');

      const state = useSessionStore.getState();
      expect(state.error).toBe('Something went wrong');
    });

    it('should clear error by setting to null', () => {
      useSessionStore.getState().setError('Error occurred');
      useSessionStore.getState().setError(null);

      const state = useSessionStore.getState();
      expect(state.error).toBeNull();
    });
  });
});
