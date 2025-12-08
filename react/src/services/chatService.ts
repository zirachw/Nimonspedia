import axios from "axios";
import type {
  ChatRoom,
  ChatMessage,
  CreateRoomParams,
  CreateMessageParams,
  GetMessagesParams,
  ApiResponse,
} from "@/types/chat";

const API_BASE_URL = "http://localhost:3000";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

export const chatService = {
  async getRooms(userId: number, role: string): Promise<ChatRoom[]> {
    const response = await api.get<ApiResponse<ChatRoom[]>>(
      `/api/chat/rooms`,
      {
        params: { user_id: userId, role },
      }
    );
    return response.data.data;
  },

  async getMessages(params: GetMessagesParams): Promise<ChatMessage[]> {
    const response = await api.get<ApiResponse<ChatMessage[]>>(
      `/api/chat/rooms/${params.room_id}/messages`,
      {
        params: {
          limit: params.limit || 50,
          offset: params.offset || 0,
        },
      }
    );
    return response.data.data;
  },

  async createRoom(params: CreateRoomParams): Promise<ChatRoom> {
    const response = await api.post<ApiResponse<ChatRoom>>(
      `/api/chat/rooms`,
      params
    );
    return response.data.data;
  },

  async sendMessage(params: CreateMessageParams): Promise<ChatMessage> {
    const response = await api.post<ApiResponse<ChatMessage>>(
      `/api/chat/messages`,
      params
    );
    return response.data.data;
  },

  async markMessageAsRead(messageId: number): Promise<void> {
    await api.patch(`/api/chat/messages/${messageId}/read`);
  },

  async markRoomAsRead(roomId: number, userId: number): Promise<void> {
    await api.post(`/api/chat/rooms/${roomId}/read`, { user_id: userId });
  },
};
