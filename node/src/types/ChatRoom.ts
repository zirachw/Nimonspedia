export interface ChatRoomData {
  id: number;
  buyer_id: number;
  seller_id: number;
  order_id: number | null;
  created_at: Date;
  updated_at: Date;
  buyer_name?: string;
  seller_name?: string;
  store_name?: string;
  last_message?: string;
  last_message_at?: Date;
  unread_count?: number;
}

export interface CreateRoomParams {
  buyer_id: number;
  seller_id: number;
  order_id?: number;
}
