import { DatabaseService } from "../services/DatabaseService.js";

interface ChatMessageData {
  id: number;
  room_id: number;
  sender_id: number;
  message: string;
  is_read: boolean;
  created_at: Date;
  sender_name?: string;
  sender_role?: string;
}

interface CreateMessageParams {
  room_id: number;
  sender_id: number;
  message: string;
}

interface PaginationParams {
  limit?: number;
  offset?: number;
}

class ChatMessage {
  private db: DatabaseService;

  constructor() {
    this.db = DatabaseService.getInstance();
  }

  async getMessages(
    roomId: number,
    pagination: PaginationParams = {}
  ): Promise<ChatMessageData[]> {
    const limit = pagination.limit || 50;
    const offset = pagination.offset || 0;

    const query = `
      SELECT
        cm.id,
        cm.room_id,
        cm.sender_id,
        cm.message,
        cm.is_read,
        cm.created_at,
        u.full_name AS sender_name,
        u.role AS sender_role
      FROM chat_messages cm
      INNER JOIN users u ON cm.sender_id = u.id
      WHERE cm.room_id = $1
      ORDER BY cm.created_at ASC
      LIMIT $2 OFFSET $3
    `;

    const result = await this.db.query(query, [roomId, limit, offset]);
    return result.rows;
  }

  async getMessageCount(roomId: number): Promise<number> {
    const query = `
      SELECT COUNT(*)::INTEGER AS count
      FROM chat_messages
      WHERE room_id = $1
    `;

    const result = await this.db.query(query, [roomId]);
    return result.rows[0].count;
  }

  async createMessage(params: CreateMessageParams): Promise<ChatMessageData> {
    const query = `
      INSERT INTO chat_messages (room_id, sender_id, message)
      VALUES ($1, $2, $3)
      RETURNING id, room_id, sender_id, message, is_read, created_at
    `;

    const result = await this.db.query(query, [
      params.room_id,
      params.sender_id,
      params.message,
    ]);

    const message = result.rows[0];

    const senderQuery = `
      SELECT full_name, role FROM users WHERE id = $1
    `;
    const senderResult = await this.db.query(senderQuery, [params.sender_id]);

    return {
      ...message,
      sender_name: senderResult.rows[0].full_name,
      sender_role: senderResult.rows[0].role,
    };
  }

  async markAsRead(messageId: number): Promise<void> {
    const query = `
      UPDATE chat_messages
      SET is_read = TRUE
      WHERE id = $1
    `;

    await this.db.query(query, [messageId]);
  }

  async markRoomAsRead(roomId: number, userId: number): Promise<void> {
    const query = `
      UPDATE chat_messages
      SET is_read = TRUE
      WHERE room_id = $1
        AND sender_id != $2
        AND is_read = FALSE
    `;

    await this.db.query(query, [roomId, userId]);
  }

  async getUnreadCount(roomId: number, userId: number): Promise<number> {
    const query = `
      SELECT COUNT(*)::INTEGER AS count
      FROM chat_messages
      WHERE room_id = $1
        AND sender_id != $2
        AND is_read = FALSE
    `;

    const result = await this.db.query(query, [roomId, userId]);
    return result.rows[0].count;
  }

  async deleteMessage(messageId: number): Promise<void> {
    const query = `DELETE FROM chat_messages WHERE id = $1`;
    await this.db.query(query, [messageId]);
  }

  async getLatestMessage(roomId: number): Promise<ChatMessageData | null> {
    const query = `
      SELECT
        cm.id,
        cm.room_id,
        cm.sender_id,
        cm.message,
        cm.is_read,
        cm.created_at,
        u.full_name AS sender_name,
        u.role AS sender_role
      FROM chat_messages cm
      INNER JOIN users u ON cm.sender_id = u.id
      WHERE cm.room_id = $1
      ORDER BY cm.created_at DESC
      LIMIT 1
    `;

    const result = await this.db.query(query, [roomId]);
    return result.rows.length > 0 ? result.rows[0] : null;
  }
}

export { ChatMessage, ChatMessageData, CreateMessageParams, PaginationParams };
