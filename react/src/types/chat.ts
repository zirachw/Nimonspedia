export interface ChatRoom {
  id: number;
  buyer_id: number;
  seller_id: number;
  order_id: number | null;
  created_at: string;
  updated_at: string;
  buyer_name: string;
  seller_name: string;
  store_name: string | null;
  last_message: string | null;
  last_message_at: string | null;
  unread_count: number;
}

export interface ChatMessage {
  id: number;
  room_id: number;
  sender_id: number;
  sender_name: string;
  sender_role: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface CreateRoomParams {
  buyer_id: number;
  seller_id: number;
  order_id?: number;
}

export interface CreateMessageParams {
  room_id: number;
  sender_id: number;
  message: string;
}

export interface GetMessagesParams {
  room_id: number;
  limit?: number;
  offset?: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}
