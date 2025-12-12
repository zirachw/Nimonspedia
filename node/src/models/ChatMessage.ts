import { DatabaseService } from "../services/DatabaseService.js";

export interface ChatMessageData {
  message_id: number;
  store_id: number;
  buyer_id: number;
  sender_id: number;
  message_type: "text" | "image" | "item_preview";
  content: string;
  product_id: number | null;
  is_read: boolean;
  created_at: Date;
  sender_name?: string;
  sender_role?: string;
  product_name?: string;
  product_price?: number;
  product_image?: string;
}

export interface CreateMessageInput {
  store_id: number;
  buyer_id: number;
  sender_id: number;
  message_type?: "text" | "image" | "item_preview";
  content: string;
  product_id?: number;
}

export class ChatMessageModel {
  private db: DatabaseService;

  constructor() {
    this.db = DatabaseService.getInstance();
  }

  async createMessage(data: CreateMessageInput): Promise<ChatMessageData> {
    const result = await this.db.query(
      `INSERT INTO chat_messages (store_id, buyer_id, sender_id, message_type, content, product_id)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        data.store_id,
        data.buyer_id,
        data.sender_id,
        data.message_type || "text",
        data.content,
        data.product_id || null,
      ]
    );

    const message = result.rows[0];

    const messageWithDetails = await this.getMessageById(message.message_id);
    return messageWithDetails!;
  }

  async getMessageById(messageId: number): Promise<ChatMessageData | null> {
    const result = await this.db.query(
      `SELECT cm.*,
              u.full_name AS sender_name, u.role AS sender_role,
              p.name AS product_name, p.price AS product_price, p.image_path AS product_image
       FROM chat_messages cm
       JOIN users u ON cm.sender_id = u.id
       LEFT JOIN products p ON cm.product_id = p.id
       WHERE cm.message_id = $1`,
      [messageId]
    );

    return result.rows[0] || null;
  }

  async getMessagesByRoom(
    storeId: number,
    buyerId: number,
    limit: number = 50,
    offset: number = 0
  ): Promise<ChatMessageData[]> {
    const result = await this.db.query(
      `SELECT cm.*,
              u.full_name AS sender_name, u.role AS sender_role,
              p.name AS product_name, p.price AS product_price, p.image_path AS product_image
       FROM chat_messages cm
       JOIN users u ON cm.sender_id = u.id
       LEFT JOIN products p ON cm.product_id = p.id
       WHERE cm.store_id = $1 AND cm.buyer_id = $2
       ORDER BY cm.created_at DESC
       LIMIT $3 OFFSET $4`,
      [storeId, buyerId, limit, offset]
    );

    return result.rows.reverse();
  }

  async markAsRead(storeId: number, buyerId: number, userId: number): Promise<void> {
    await this.db.query(
      `UPDATE chat_messages
       SET is_read = TRUE
       WHERE store_id = $1 AND buyer_id = $2 AND sender_id != $3 AND is_read = FALSE`,
      [storeId, buyerId, userId]
    );
  }

  async getUnreadCount(storeId: number, buyerId: number, userId: number): Promise<number> {
    const result = await this.db.query(
      `SELECT COUNT(*) FROM chat_messages
       WHERE store_id = $1 AND buyer_id = $2 AND sender_id != $3 AND is_read = FALSE`,
      [storeId, buyerId, userId]
    );

    return parseInt(result.rows[0].count, 10);
  }
}
