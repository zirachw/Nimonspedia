import { useState, useEffect, useCallback, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import type { ChatMessage } from '@/types/chat';

interface UseChatSocketReturn {
  socket: Socket | null;
  isConnected: boolean;
  joinRoom: (storeId: number, buyerId: number) => void;
  leaveRoom: (storeId: number, buyerId: number) => void;
  sendMessage: (storeId: number, buyerId: number, content: string, messageType?: 'text' | 'image' | 'item_preview', productId?: number) => void;
  startTyping: (storeId: number, buyerId: number) => void;
  stopTyping: (storeId: number, buyerId: number) => void;
  loadMore: (storeId: number, buyerId: number, offset: number) => void;
  messages: ChatMessage[];
  typingUsers: Map<number, string>;
  error: string | null;
  onRoomUpdate: (callback: () => void) => void;
  onHasMoreMessages: (callback: (hasMore: boolean) => void) => void;
}

export const useChatSocket = (): UseChatSocketReturn => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [typingUsers, setTypingUsers] = useState<Map<number, string>>(new Map());
  const [error, setError] = useState<string | null>(null);
  const typingTimeouts = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());
  const roomUpdateCallback = useRef<(() => void) | null>(null);
  const hasMoreMessagesCallback = useRef<((hasMore: boolean) => void) | null>(null);

  useEffect(() => {
    const socketInstance = io('/chat', {
      withCredentials: true,
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
    });

    socketInstance.on('connect', () => {
      setIsConnected(true);
      setError(null);
    });

    socketInstance.on('disconnect', () => {
      setIsConnected(false);
    });

    socketInstance.on('connect_error', () => {
      setError('Failed to connect to chat server');
      setIsConnected(false);
    });

    socketInstance.on('chat:joined', (data: { room: unknown; messages: ChatMessage[] }) => {
      setMessages(data.messages);
      setError(null);
      if (hasMoreMessagesCallback.current) {
        hasMoreMessagesCallback.current(data.messages.length === 50);
      }
    });

    socketInstance.on('chat:message', (message: ChatMessage) => {
      setMessages((prev) => [...prev, message]);
    });

    socketInstance.on('chat:more_messages', (newMessages: ChatMessage[]) => {
      setMessages((prev) => [...newMessages, ...prev]);
      if (hasMoreMessagesCallback.current) {
        hasMoreMessagesCallback.current(newMessages.length === 50);
      }
    });

    socketInstance.on('chat:typing', (data: { userId: number; userName: string }) => {
      setTypingUsers((prev) => {
        const next = new Map(prev);
        next.set(data.userId, data.userName);
        return next;
      });

      if (typingTimeouts.current.has(data.userId)) {
        clearTimeout(typingTimeouts.current.get(data.userId)!);
      }

      const timeout = setTimeout(() => {
        setTypingUsers((prev) => {
          const next = new Map(prev);
          next.delete(data.userId);
          return next;
        });
        typingTimeouts.current.delete(data.userId);
      }, 3000);

      typingTimeouts.current.set(data.userId, timeout);
    });

    socketInstance.on('chat:stop_typing', (data: { userId: number }) => {
      if (typingTimeouts.current.has(data.userId)) {
        clearTimeout(typingTimeouts.current.get(data.userId)!);
        typingTimeouts.current.delete(data.userId);
      }

      setTypingUsers((prev) => {
        const next = new Map(prev);
        next.delete(data.userId);
        return next;
      });
    });

    socketInstance.on('chat:messages_read', (data: { readerId: number; storeId: number; buyerId: number }) => {
      setMessages((prev) =>
        prev.map((msg) =>
          msg.sender_id !== data.readerId && msg.store_id === data.storeId && msg.buyer_id === data.buyerId
            ? { ...msg, is_read: true }
            : msg
        )
      );
    });

    socketInstance.on('chat:room_update', () => {
      if (roomUpdateCallback.current) {
        roomUpdateCallback.current();
      }
    });

    socketInstance.on('chat:error', (data: { message: string }) => {
      setError(data.message);
    });

    setSocket(socketInstance);

    return () => {
      typingTimeouts.current.forEach((timeout) => clearTimeout(timeout));
      typingTimeouts.current.clear();
      socketInstance.disconnect();
    };
  }, []);

  const joinRoom = useCallback((storeId: number, buyerId: number) => {
    if (socket) {
      socket.emit('chat:join', { storeId, buyerId });
    }
  }, [socket]);

  const leaveRoom = useCallback((storeId: number, buyerId: number) => {
    if (socket) {
      socket.emit('chat:leave', { storeId, buyerId });
      setMessages([]);
      setTypingUsers(new Map());
    }
  }, [socket]);

  const sendMessage = useCallback((
    storeId: number,
    buyerId: number,
    content: string,
    messageType: 'text' | 'image' | 'item_preview' = 'text',
    productId?: number
  ) => {
    if (socket && content.trim()) {
      socket.emit('chat:message', {
        storeId,
        buyerId,
        content: content.trim(),
        messageType,
        productId,
      });
    }
  }, [socket]);

  const startTyping = useCallback((storeId: number, buyerId: number) => {
    if (socket) {
      socket.emit('chat:typing', { storeId, buyerId });
    }
  }, [socket]);

  const stopTyping = useCallback((storeId: number, buyerId: number) => {
    if (socket) {
      socket.emit('chat:stop_typing', { storeId, buyerId });
    }
  }, [socket]);

  const loadMore = useCallback((storeId: number, buyerId: number, offset: number) => {
    if (socket) {
      socket.emit('chat:load_more', { storeId, buyerId, offset });
    }
  }, [socket]);

  const onRoomUpdate = useCallback((callback: () => void) => {
    roomUpdateCallback.current = callback;
  }, []);

  const onHasMoreMessages = useCallback((callback: (hasMore: boolean) => void) => {
    hasMoreMessagesCallback.current = callback;
  }, []);

  return {
    socket,
    isConnected,
    joinRoom,
    leaveRoom,
    sendMessage,
    startTyping,
    stopTyping,
    loadMore,
    messages,
    typingUsers,
    error,
    onRoomUpdate,
    onHasMoreMessages,
  };
};
