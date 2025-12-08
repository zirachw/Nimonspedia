import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import ChatList from "@/components/chat/ChatList";
import ChatDetail from "@/components/chat/ChatDetail";

export default function ChatPage() {
  // TODO: Replace with actual auth context when Person 1 completes middleware
  // For now, using hardcoded test user (aram - buyer_id=3 from seed data)
  const [userId] = useState(3);
  const [userRole] = useState("BUYER");

  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();

  const handleBackToList = () => {
    navigate("/chat");
  };

  return (
    <div className="h-screen flex flex-col bg-gray-100">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-4 py-4 shadow-sm">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-2xl font-bold text-gray-900">Messages</h1>
          <p className="text-sm text-gray-500 mt-1">
            {userRole === "BUYER"
              ? "Chat with sellers"
              : "Respond to buyer inquiries"}
          </p>
        </div>
      </header>

      {/* Main content */}
      <div className="flex-1 overflow-hidden">
        <div className="max-w-7xl mx-auto h-full">
          {/* Desktop layout: Side-by-side */}
          <div className="hidden lg:grid lg:grid-cols-3 h-full">
            {/* Chat list (left sidebar) */}
            <div className="col-span-1 bg-white border-r border-gray-200 overflow-y-auto">
              <ChatList userId={userId} userRole={userRole} />
            </div>

            {/* Chat detail (main area) */}
            <div className="col-span-2 bg-gray-50">
              {roomId ? (
                <ChatDetail roomId={parseInt(roomId)} userId={userId} />
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-gray-500">
                  <svg
                    className="w-24 h-24 mb-4 text-gray-300"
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
                  <p className="text-lg font-medium">Select a conversation</p>
                  <p className="text-sm mt-2">
                    Choose a chat from the list to view messages
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Mobile/Tablet layout: Stack and toggle */}
          <div className="lg:hidden h-full bg-white">
            {roomId ? (
              <ChatDetail
                roomId={parseInt(roomId)}
                userId={userId}
                onBack={handleBackToList}
              />
            ) : (
              <ChatList userId={userId} userRole={userRole} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
