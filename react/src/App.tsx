import { Routes, Route, Navigate } from "react-router-dom";
import AuctionList from "@/pages/auction/AuctionList";
import AuctionDetail from "@/pages/auction/AuctionDetail";
import ChatPage from "@/pages/chat/ChatPage";
import AdminLogin from "@/pages/admin/AdminLogin";
import AdminDashboard from "@/pages/admin/AdminDashboard";
import ReviewManagement from "@/pages/admin/ReviewManagement";
import SellerAuctions from "@/pages/seller/SellerAuctions";
import NotificationSettingsPage from "@/pages/NotificationSettingsPage";
import { PushNotificationPrompt } from "@/components/common/PushNotificationPrompt";

function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Navigate to="/auctions" replace />} />
        <Route path="/auctions" element={<AuctionList />} />
        <Route path="/auctions/:id" element={<AuctionDetail />} />
        <Route path="/chat" element={<ChatPage />} />
        <Route path="/seller/auctions" element={<SellerAuctions />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/reviews" element={<ReviewManagement />} />
        <Route path="/settings/notifications" element={<NotificationSettingsPage />} />
      </Routes>
      
      {/* Push Notification Prompt - Shows after 5 seconds if not subscribed */}
      <PushNotificationPrompt />
    </>
  );
}

export default App;
