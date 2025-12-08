import { Routes, Route, Navigate } from "react-router-dom";
import AuctionList from "@/pages/auction/AuctionList";
import AuctionDetail from "@/pages/auction/AuctionDetail";
import ChatPage from "@/pages/chat/ChatPage";
import AdminLogin from "@/pages/admin/AdminLogin";
import AdminDashboard from "@/pages/admin/AdminDashboard";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/chat" replace />} />
      <Route path="/auctions" element={<AuctionList />} />
      <Route path="/auctions/:id" element={<AuctionDetail />} />
      <Route path="/chat" element={<ChatPage />} />
      <Route path="/chat/:roomId" element={<ChatPage />} />
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/admin/dashboard" element={<AdminDashboard />} />
    </Routes>
  );
}

export default App;
