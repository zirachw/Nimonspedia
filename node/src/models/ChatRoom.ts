import { DatabaseService } from "../services/DatabaseService.js";

export interface ChatRoomData {
  store_id: number;
  buyer_id: number;
  last_message_at: Date | null;
  created_at: Date;
  updated_at: Date;
  store_name?: string;
  store_logo?: string;
  buyer_name?: string;
  seller_id?: number;
  unread_count?: number;
  last_message_preview?: string;
  last_message_type?: 'text' | 'image' | 'item_preview';
}

export interface CreateChatRoomInput {
  store_id: number;
  buyer_id: number;
}

export class ChatRoomModel {
  private db: DatabaseService;

  constructor() {
    this.db = DatabaseService.getInstance();
  }

  async createOrGetRoom(data: CreateChatRoomInput): Promise<ChatRoomData> {
    const existing = await this.db.query(
      `SELECT * FROM chat_rooms WHERE store_id = $1 AND buyer_id = $2`,
      [data.store_id, data.buyer_id]
    );

    if (existing.rows.length > 0) {
      return existing.rows[0];
    }

    const result = await this.db.query(
      `INSERT INTO chat_rooms (store_id, buyer_id)
       VALUES ($1, $2)
       RETURNING *`,
      [data.store_id, data.buyer_id]
    );

    return result.rows[0];
  }

  async getRoomsByBuyer(buyerId: number, search: string = ""): Promise<ChatRoomData[]> {
    const searchPattern = `%${search}%`;
    const result = await this.db.query(
      `SELECT cr.*,
              s.name AS store_name, s.logo AS store_logo, s.user_id AS seller_id,
              (SELECT COUNT(*) FROM chat_messages
               WHERE store_id = cr.store_id AND buyer_id = cr.buyer_id
               AND is_read = FALSE AND sender_id != $1) AS unread_count,
              (SELECT content FROM chat_messages
               WHERE store_id = cr.store_id AND buyer_id = cr.buyer_id
               ORDER BY created_at DESC LIMIT 1) AS last_message_preview,
              (SELECT message_type FROM chat_messages
               WHERE store_id = cr.store_id AND buyer_id = cr.buyer_id
               ORDER BY created_at DESC LIMIT 1) AS last_message_type
       FROM chat_rooms cr
       JOIN stores s ON cr.store_id = s.id
       WHERE cr.buyer_id = $1 AND s.name ILIKE $2
       ORDER BY cr.last_message_at DESC NULLS LAST`,
      [buyerId, searchPattern]
    );

    return result.rows;
  }

  async getRoomsBySeller(sellerId: number, search: string = ""): Promise<ChatRoomData[]> {
    const searchPattern = `%${search}%`;
    const result = await this.db.query(
      `SELECT cr.*,
              u.full_name AS buyer_name,
              s.name AS store_name, s.user_id AS seller_id,
              (SELECT COUNT(*) FROM chat_messages
               WHERE store_id = cr.store_id AND buyer_id = cr.buyer_id
               AND is_read = FALSE AND sender_id != $1) AS unread_count,
              (SELECT content FROM chat_messages
               WHERE store_id = cr.store_id AND buyer_id = cr.buyer_id
               ORDER BY created_at DESC LIMIT 1) AS last_message_preview,
              (SELECT message_type FROM chat_messages
               WHERE store_id = cr.store_id AND buyer_id = cr.buyer_id
               ORDER BY created_at DESC LIMIT 1) AS last_message_type
       FROM chat_rooms cr
       JOIN stores s ON cr.store_id = s.id
       JOIN users u ON cr.buyer_id = u.id
       WHERE s.user_id = $1 AND u.full_name ILIKE $2
       ORDER BY cr.last_message_at DESC NULLS LAST`,
      [sellerId, searchPattern]
    );

    return result.rows;
  }

  async getRoomByIds(storeId: number, buyerId: number): Promise<ChatRoomData | null> {
    const result = await this.db.query(
      `SELECT cr.*, s.name AS store_name, s.logo AS store_logo, s.user_id AS seller_id
       FROM chat_rooms cr
       JOIN stores s ON cr.store_id = s.id
       WHERE cr.store_id = $1 AND cr.buyer_id = $2`,
      [storeId, buyerId]
    );

    return result.rows[0] || null;
  }

  async updateLastMessageAt(storeId: number, buyerId: number): Promise<void> {
    await this.db.query(
      `UPDATE chat_rooms
       SET last_message_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
       WHERE store_id = $1 AND buyer_id = $2`,
      [storeId, buyerId]
    );
  }

  async getStoresBuyerCanChat(): Promise<{ id: number; name: string; logo: string | null }[]> {
    const result = await this.db.query(
      `SELECT id, name, logo FROM stores ORDER BY name ASC`,
      []
    );

    return result.rows;
  }
}
