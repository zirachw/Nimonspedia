import { useState, useEffect, useRef } from "react";
import { chatService } from "@/services/chatService";
import type { ChatMessage } from "@/types/chat";

interface ChatDetailProps {
  roomId: number;
  userId: number;
  onBack?: () => void;
}

export default function ChatDetail({ roomId, userId, onBack }: ChatDetailProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadMessages();
    markRoomAsRead();
  }, [roomId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadMessages = async () => {
    try {
      setLoading(true);
      setError(null);
      console.log('[ChatDetail] Loading messages for room:', roomId);
      const data = await chatService.getMessages({ room_id: roomId });
      console.log('[ChatDetail] Received messages:', data);
      console.log('[ChatDetail] Number of messages:', data?.length || 0);
      setMessages(data);
    } catch (err) {
      setError("Failed to load messages");
      console.error('[ChatDetail] Error loading messages:', err);
    } finally {
      setLoading(false);
    }
  };

  const markRoomAsRead = async () => {
    try {
      await chatService.markRoomAsRead(roomId, userId);
    } catch (err) {
      console.error("Failed to mark messages as read:", err);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || sending) return;

    try {
      setSending(true);
      const message = await chatService.sendMessage({
        room_id: roomId,
        sender_id: userId,
        message: newMessage.trim(),
      });
      setMessages((prev) => [...prev, message]);
      setNewMessage("");
    } catch (err) {
      console.error("Failed to send message:", err);
      alert("Failed to send message. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const formatMessageTime = (timestamp: string): string => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatMessageDate = (timestamp: string): string => {
    const date = new Date(timestamp);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return "Today";
    } else if (date.toDateString() === yesterday.toDateString()) {
      return "Yesterday";
    } else {
      return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: date.getFullYear() !== today.getFullYear() ? "numeric" : undefined,
      });
    }
  };

  const shouldShowDateSeparator = (index: number): boolean => {
    if (index === 0) return true;
    const currentDate = new Date(messages[index].created_at).toDateString();
    const previousDate = new Date(messages[index - 1].created_at).toDateString();
    return currentDate !== previousDate;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-gray-500">Loading messages...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <div className="text-red-500 mb-4">{error}</div>
        <button
          onClick={loadMessages}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header with Profile Picture */}
      <div className="flex items-center gap-3 p-4 bg-white">
        {onBack && (
          <button
            onClick={onBack}
            className="lg:hidden p-2 hover:bg-gray-100 rounded-full transition-colors"
            aria-label="Back to chat list"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 19l-7-7 7-7"
              />
            </svg>
          </button>
        )}
        {/* Profile Picture */}
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white font-semibold flex-shrink-0">
          {messages.length > 0 && messages[0].sender_id !== userId
            ? messages[0].sender_name.charAt(0).toUpperCase()
            : messages.length > 0 && messages.find(m => m.sender_id !== userId)
              ? messages.find(m => m.sender_id !== userId)!.sender_name.charAt(0).toUpperCase()
              : "C"}
        </div>
        {/* Name */}
        <h2 className="font-semibold text-gray-900">
          {messages.length > 0 && messages[0].sender_id !== userId
            ? messages[0].sender_name
            : messages.length > 0 && messages.find(m => m.sender_id !== userId)
              ? messages.find(m => m.sender_id !== userId)!.sender_name
              : "Chat"}
        </h2>
      </div>

      {/* Messages */}
      <div
        ref={messagesContainerRef}
        className="flex-1 overflow-y-auto px-12 py-8 space-y-6 bg-gray-50"
      >
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-500">
            <svg
              className="w-16 h-16 mb-4 text-gray-300"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
              />
            </svg>
            <p>No messages yet</p>
            <p className="text-sm mt-2">Send a message to start the conversation</p>
          </div>
        ) : (
          messages.map((message, index) => (
            <div key={message.id}>
              {/* Date separator */}
              {shouldShowDateSeparator(index) && (
                <div className="flex items-center justify-center my-12">
                  <div className="px-6 py-3 text-xs font-medium text-gray-600 bg-white rounded-full shadow-sm">
                    {formatMessageDate(message.created_at)}
                  </div>
                </div>
              )}

              {/* Message bubble */}
              <div
                className={`flex ${
                  message.sender_id === userId ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-xs md:max-w-md lg:max-w-lg xl:max-w-xl px-6 py-5 rounded-lg ${
                    message.sender_id === userId
                      ? "bg-[#B7EED5] text-gray-900"
                      : "bg-[#F2F4F7] text-gray-900"
                  }`}
                >
                  <p className="text-sm whitespace-pre-wrap break-words mb-1">
                    {message.message}
                  </p>
                  <p className="text-xs text-gray-500">
                    {formatMessageTime(message.created_at)}
                  </p>
                </div>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Message input */}
      <form
        onSubmit={handleSendMessage}
        className="px-12 py-6 bg-white"
      >
        <div className="flex gap-4 mb-3">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 px-6 py-4 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-base"
            disabled={sending}
            maxLength={1000}
          />
          <button
            type="submit"
            disabled={!newMessage.trim() || sending}
            className="px-10 py-4 bg-blue-500 text-white rounded-full hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors font-medium text-base"
          >
            {sending ? "Sending..." : "Send"}
          </button>
        </div>
        <p className="text-xs text-gray-500 pl-6">
          {newMessage.length}/1000 characters
        </p>
      </form>
    </div>
  );
}
