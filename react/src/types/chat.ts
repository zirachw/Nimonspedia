export interface ChatRoom {
  store_id: number;
  buyer_id: number;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
  store_name?: string;
  store_logo?: string | null;
  buyer_name?: string;
  seller_id?: number;
  unread_count?: number;
  last_message_preview?: string;
  last_message_type?: 'text' | 'image' | 'item_preview';
}

export interface ChatMessage {
  message_id: number;
  store_id: number;
  buyer_id: number;
  sender_id: number;
  content: string;
  message_type: 'text' | 'image' | 'item_preview';
  product_id: number | null;
  product_image?: string | null;
  is_read: boolean;
  created_at: string;
  sender_name?: string;
  sender_email?: string;
}

export interface Store {
  id: number;
  name: string;
  logo: string | null;
}

export interface Product {
  id: number;
  name: string;
  image_path: string | null;
}
