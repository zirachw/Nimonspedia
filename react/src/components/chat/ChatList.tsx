import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { chatService } from "@/services/chatService";
import type { ChatRoom } from "@/types/chat";

interface ChatListProps {
  userId: number;
  userRole: string;
}

export default function ChatList({ userId, userRole }: ChatListProps) {
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { roomId } = useParams<{ roomId: string }>();

  useEffect(() => {
    loadRooms();
  }, [userId, userRole]);

  const loadRooms = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await chatService.getRooms(userId, userRole);
      setRooms(data);
    } catch (err) {
      setError("Failed to load chat rooms");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const formatTimestamp = (timestamp: string | null): string => {
    if (!timestamp) return "";
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const getOtherPersonName = (room: ChatRoom): string => {
    return userRole === "BUYER" ? room.seller_name : room.buyer_name;
  };

  const handleRoomClick = (roomId: number) => {
    navigate(`/chat/${roomId}`);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading chats...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <div className="text-red-500 mb-4">{error}</div>
        <button
          onClick={loadRooms}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          Retry
        </button>
      </div>
    );
  }

  if (rooms.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-gray-500">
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
        <p className="text-lg">No conversations yet</p>
        <p className="text-sm mt-2">
          {userRole === "BUYER"
            ? "Start chatting with sellers from product pages"
            : "Buyers will reach out to you"}
        </p>
      </div>
    );
  }

  return (
    <div className="px-4 py-2">
      {rooms.map((room) => {
        const isSelected = roomId === String(room.id);

        return (
          <div
            key={room.id}
            onClick={() => handleRoomClick(room.id)}
            className={`p-5 my-2 cursor-pointer transition-colors duration-150 flex items-start gap-4 rounded-xl ${
              isSelected ? 'bg-[#E5FFF3]' : 'hover:bg-[#F2F4F7]'
            }`}
          >
            {/* Avatar placeholder */}
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white font-semibold flex-shrink-0">
              {getOtherPersonName(room).charAt(0).toUpperCase()}
            </div>

            {/* Chat info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between mb-1">
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-900 truncate">
                    {getOtherPersonName(room)}
                  </h3>
                  {room.store_name && (
                    <p className="text-xs text-gray-500 truncate">
                      {room.store_name}
                    </p>
                  )}
                </div>
                <span className="text-xs text-gray-500 ml-2 flex-shrink-0">
                  {formatTimestamp(room.last_message_at)}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <p
                  className={`text-sm truncate ${
                    room.unread_count > 0
                      ? "font-semibold text-gray-900"
                      : "text-gray-600"
                  }`}
                >
                  {room.last_message || "No messages yet"}
                </p>
                {room.unread_count > 0 && (
                  <span className="ml-2 px-2 py-0.5 text-xs font-semibold text-white bg-blue-500 rounded-full flex-shrink-0">
                    {room.unread_count > 99 ? "99+" : room.unread_count}
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
