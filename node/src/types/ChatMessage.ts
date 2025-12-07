export interface ChatMessageData {
  id: number;
  room_id: number;
  sender_id: number;
  message: string;
  is_read: boolean;
  created_at: Date;
  sender_name?: string;
  sender_role?: string;
}

export interface CreateMessageParams {
  room_id: number;
  sender_id: number;
  message: string;
}

export interface PaginationParams {
  limit?: number;
  offset?: number;
}
