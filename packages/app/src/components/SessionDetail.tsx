import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import apiService from '../services/api';
import socketService from '../services/socket';
import type { Session, Message } from '../types';

// Utility function to format timestamps in human-readable format
function formatTimestamp(timestamp: string | Date): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMinutes = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMinutes < 1) {
    return 'just now';
  } else if (diffMinutes < 60) {
    return `${diffMinutes} ${diffMinutes === 1 ? 'minute' : 'minutes'} ago`;
  } else if (diffHours < 24) {
    return `${diffHours} ${diffHours === 1 ? 'hour' : 'hours'} ago`;
  } else if (diffDays < 7) {
    return `${diffDays} ${diffDays === 1 ? 'day' : 'days'} ago`;
  } else {
    // For older messages, show the time in 12-hour format
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  }
}

interface MessageCardProps {
  message: Message;
}

function MessageCard({ message }: MessageCardProps) {
  const roleStyles = {
    user: {
      container: 'bg-blue-900/30 border-blue-500/30',
      header: 'text-blue-400',
      icon: '👤',
    },
    assistant: {
      container: 'bg-purple-900/30 border-purple-500/30',
      header: 'text-purple-400',
      icon: '🤖',
    },
    system: {
      container: 'bg-gray-700/50 border-gray-500/30',
      header: 'text-gray-400',
      icon: '⚙️',
    },
  };

  const style = roleStyles[message.role];

  // Function to detect and render code blocks
  const renderContent = (content: string) => {
    // Match code blocks with triple backticks
    const codeBlockRegex = /```(\w+)?\n([\s\S]*?)```/g;
    const parts: (string | JSX.Element)[] = [];
    let lastIndex = 0;
    let match;

    while ((match = codeBlockRegex.exec(content)) !== null) {
      // Add text before code block
      if (match.index > lastIndex) {
        parts.push(content.substring(lastIndex, match.index));
      }

      const language = match[1] || 'plaintext';
      const code = match[2].trim();

      // Add code block with syntax highlighting styling
      parts.push(
        <div key={match.index} className="my-3 relative group">
          <div className="bg-gray-900 rounded-lg p-4 border border-gray-600 relative">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-gray-400 font-mono">{language}</span>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(code);
                }}
                className="text-xs text-gray-400 hover:text-white transition-colors px-2 py-1 rounded bg-gray-800 hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-primary-500"
                data-testid="copy-code-button"
              >
                📋 Copy
              </button>
            </div>
            <SyntaxHighlighter
              language={language}
              style={vscDarkPlus}
              customStyle={{
                margin: 0,
                padding: 0,
                background: 'transparent',
                fontSize: '0.875rem',
              }}
              codeTagProps={{
                style: {
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
                }
              }}
            >
              {code}
            </SyntaxHighlighter>
          </div>
        </div>
      );

      lastIndex = match.index + match[0].length;
    }

    // Add remaining text after last code block
    if (lastIndex < content.length) {
      parts.push(content.substring(lastIndex));
    }

    return parts.length > 0 ? parts : content;
  };

  return (
    <div
      className={`rounded-lg p-4 border ${style.container}`}
      data-testid="message"
      data-message-id={message.id}
      data-message-role={message.role}
    >
      <div className="flex items-center gap-2 mb-2">
        <span className="text-xl">{style.icon}</span>
        <span className={`font-semibold capitalize ${style.header}`} data-testid="message-role">
          {message.role}
        </span>
        <span className="text-xs text-gray-400 ml-auto" data-testid="message-timestamp">
          {formatTimestamp(message.timestamp)}
        </span>
      </div>
      <div className="text-white whitespace-pre-wrap break-words">
        {renderContent(message.content)}
      </div>
    </div>
  );
}

export default function SessionDetail() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messageListRef = useRef<HTMLDivElement>(null);
  const [userHasScrolledUp, setUserHasScrolledUp] = useState(false);

  const [session, setSession] = useState<Session | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [streamingMessage, setStreamingMessage] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Check if user is scrolled to bottom
  const isScrolledToBottom = () => {
    if (!messageListRef.current) return true;
    const { scrollTop, scrollHeight, clientHeight } = messageListRef.current;
    // Consider "at bottom" if within 50px of bottom
    return scrollHeight - scrollTop - clientHeight < 50;
  };

  // Handle scroll events to track if user has scrolled up
  const handleScroll = () => {
    const atBottom = isScrolledToBottom();
    setUserHasScrolledUp(!atBottom);
  };

  // Auto-scroll to bottom when new messages arrive (only if user hasn't scrolled up)
  const scrollToBottom = () => {
    if (!userHasScrolledUp) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, userHasScrolledUp]);

  // Fetch session and messages on mount
  useEffect(() => {
    if (sessionId) {
      loadSessionAndMessages();
    }
  }, [sessionId]);

  // Set up Socket.io for real-time message updates
  useEffect(() => {
    if (!sessionId) return;

    // Connect to Socket.io
    socketService.connect();

    // Subscribe to this session's room to receive messages
    socketService.subscribeToSession(sessionId, (result) => {
      if (result.success) {
        console.log(`✅ Subscribed to session ${sessionId} - will receive real-time messages`);
      } else {
        console.error(`❌ Failed to subscribe to session ${sessionId}:`, result.error);
      }
    });

    // Listen for new messages
    const handleMessageReceived = ({ message }: { message: Message }) => {
      console.log('New message received:', message);
      if (message.sessionId === sessionId) {
        setMessages((prev) => {
          // Check if message already exists (avoid duplicates)
          if (prev.some((m) => m.id === message.id)) {
            return prev;
          }
          return [...prev, message];
        });
        // Clear streaming message when complete message received
        setStreamingMessage('');
      }
    };

    // Listen for message streaming chunks (if backend supports it)
    const handleMessageStream = ({ sessionId: streamSessionId, chunk }: { sessionId: string; chunk: string }) => {
      if (streamSessionId === sessionId) {
        console.log('Message stream chunk:', chunk);
        // Append streaming content to build up the message
        setStreamingMessage((prev) => prev + chunk);
      }
    };

    // Listen for session status changes
    const handleSessionStatus = ({ session: updatedSession }: { session: Session }) => {
      if (updatedSession.id === sessionId) {
        setSession((prev) => prev ? { ...prev, ...updatedSession } : updatedSession);
      }
    };

    socketService.onMessageReceived(handleMessageReceived);
    socketService.onMessageStream(handleMessageStream);
    socketService.onSessionStatusChanged(handleSessionStatus);

    // Cleanup on unmount
    return () => {
      // Unsubscribe from session room
      socketService.unsubscribeFromSession(sessionId);

      socketService.off('message:received', handleMessageReceived);
      socketService.off('message:stream', handleMessageStream);
      socketService.off('session:status', handleSessionStatus);
    };
  }, [sessionId]);

  const loadSessionAndMessages = async () => {
    if (!sessionId) return;

    try {
      setLoading(true);
      setError(null);

      // Load session details
      const sessionResponse = await apiService.getSession(sessionId);
      setSession(sessionResponse.session);

      // Load messages for this session
      const messagesResponse = await apiService.getMessages(sessionId, {
        limit: 100,
        offset: 0,
      });

      // Sort messages by timestamp (oldest first)
      const sortedMessages = messagesResponse.messages.sort(
        (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
      );

      setMessages(sortedMessages);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load session details');
      console.error('Error loading session and messages:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleBackClick = () => {
    if (session) {
      navigate(`/devices/${session.deviceId}`);
    } else {
      navigate('/');
    }
  };

  if (loading) {
    return (
      <div className="bg-gray-800 rounded-lg p-8 text-center">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
        <p className="mt-4 text-gray-400">Loading session...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-900/50 border border-red-500 rounded-lg p-6">
        <p className="text-red-200">❌ {error}</p>
        <div className="mt-4 space-x-3">
          <button
            onClick={loadSessionAndMessages}
            className="px-4 py-2 bg-red-700 hover:bg-red-600 rounded transition-colors focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-gray-900"
          >
            Retry
          </button>
          <button
            onClick={handleBackClick}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 focus:ring-offset-gray-900"
          >
            Back
          </button>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="bg-gray-800 rounded-lg p-8 text-center">
        <p className="text-gray-400 text-lg">Session not found</p>
        <button
          onClick={handleBackClick}
          className="mt-4 px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 focus:ring-offset-gray-900"
        >
          Back
        </button>
      </div>
    );
  }

  const statusColors = {
    active: 'bg-green-500',
    paused: 'bg-yellow-500',
    stopped: 'bg-gray-500',
  };

  const statusLabels = {
    active: 'Active',
    paused: 'Paused',
    stopped: 'Stopped',
  };

  return (
    <div className="space-y-6">
      {/* Session Header */}
      <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
        <button
          onClick={handleBackClick}
          className="text-gray-400 hover:text-white mb-3 inline-flex items-center gap-2 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 focus:ring-offset-gray-900 rounded px-2 py-1"
        >
          ← Back to Sessions
        </button>

        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h1 className="text-3xl font-bold text-white mb-2">
              {session.title || 'Untitled Session'}
            </h1>
            <p className="text-gray-400 font-mono text-sm">
              📁 {session.workingDirectory}
            </p>
          </div>
          <div className="ml-4">
            <span
              className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium text-white ${
                statusColors[session.status] || 'bg-gray-500'
              }`}
            >
              {statusLabels[session.status] || session.status}
            </span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4 text-sm text-gray-400">
          <div>
            <span className="text-gray-500">Started:</span>
            <span className="ml-2">{new Date(session.createdAt).toLocaleString()}</span>
          </div>
          <div>
            <span className="text-gray-500">Last Updated:</span>
            <span className="ml-2">{new Date(session.updatedAt).toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* Messages Section */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-2xl font-bold text-white">Messages</h2>
            <p className="text-gray-400 mt-1">
              {messages.length} {messages.length === 1 ? 'message' : 'messages'}
            </p>
          </div>
          <button
            onClick={loadSessionAndMessages}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded transition-colors text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 focus:ring-offset-gray-900"
          >
            🔄 Refresh
          </button>
        </div>

        {messages.length === 0 ? (
          <div className="bg-gray-800 rounded-lg p-12 text-center" data-testid="no-messages">
            <div className="text-6xl mb-4">💬</div>
            <p className="text-gray-300 text-lg font-semibold mb-2">No messages yet</p>
            <p className="text-sm text-gray-500 max-w-md mx-auto">
              This session just started. Messages will appear here as Claude Code runs and responds to your prompts.
            </p>
          </div>
        ) : (
          <div
            ref={messageListRef}
            onScroll={handleScroll}
            className="bg-gray-800 rounded-lg p-6 border border-gray-700 max-h-[600px] overflow-y-auto"
            data-testid="message-list"
          >
            <div className="space-y-4">
              {messages.map((message) => (
                <MessageCard key={message.id} message={message} />
              ))}
              {streamingMessage && (
                <div
                  className="rounded-lg p-4 border bg-purple-900/30 border-purple-500/30 animate-pulse"
                  data-testid="streaming-message"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xl">🤖</span>
                    <span className="font-semibold capitalize text-purple-400">
                      Assistant
                    </span>
                    <span className="text-xs text-gray-400 ml-auto">streaming...</span>
                  </div>
                  <div className="text-white whitespace-pre-wrap break-words">
                    {streamingMessage}
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
