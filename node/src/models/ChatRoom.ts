import { DatabaseService } from "../services/DatabaseService.js";

interface ChatRoomData {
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

interface CreateRoomParams {
  buyer_id: number;
  seller_id: number;
  order_id?: number;
}

class ChatRoom {
  private db: DatabaseService;

  constructor() {
    this.db = DatabaseService.getInstance();
  }

  async getRooms(userId: number, userRole: string): Promise<ChatRoomData[]> {
    let query = `
      SELECT
        cr.id,
        cr.buyer_id,
        cr.seller_id,
        cr.order_id,
        cr.created_at,
        cr.updated_at,
        buyer.full_name AS buyer_name,
        seller.full_name AS seller_name,
        stores.name AS store_name,
        (
          SELECT cm.message
          FROM chat_messages cm
          WHERE cm.room_id = cr.id
          ORDER BY cm.created_at DESC
          LIMIT 1
        ) AS last_message,
        (
          SELECT cm.created_at
          FROM chat_messages cm
          WHERE cm.room_id = cr.id
          ORDER BY cm.created_at DESC
          LIMIT 1
        ) AS last_message_at,
        (
          SELECT COUNT(*)
          FROM chat_messages cm
          WHERE cm.room_id = cr.id
            AND cm.is_read = FALSE
            AND cm.sender_id != $1
        )::INTEGER AS unread_count
      FROM chat_rooms cr
      INNER JOIN users buyer ON cr.buyer_id = buyer.id
      INNER JOIN users seller ON cr.seller_id = seller.id
      LEFT JOIN stores ON seller.id = stores.user_id
      WHERE ${userRole === "BUYER" ? "cr.buyer_id" : "cr.seller_id"} = $1
      ORDER BY last_message_at DESC NULLS LAST, cr.created_at DESC
    `;

    const result = await this.db.query(query, [userId]);
    return result.rows;
  }

  async getRoomByParticipants(
    buyerId: number,
    sellerId: number
  ): Promise<ChatRoomData | null> {
    const query = `
      SELECT
        cr.id,
        cr.buyer_id,
        cr.seller_id,
        cr.order_id,
        cr.created_at,
        cr.updated_at,
        buyer.full_name AS buyer_name,
        seller.full_name AS seller_name,
        stores.name AS store_name
      FROM chat_rooms cr
      INNER JOIN users buyer ON cr.buyer_id = buyer.id
      INNER JOIN users seller ON cr.seller_id = seller.id
      LEFT JOIN stores ON seller.id = stores.user_id
      WHERE cr.buyer_id = $1 AND cr.seller_id = $2
    `;

    const result = await this.db.query(query, [buyerId, sellerId]);
    return result.rows.length > 0 ? result.rows[0] : null;
  }

  async getRoomById(roomId: number): Promise<ChatRoomData | null> {
    const query = `
      SELECT
        cr.id,
        cr.buyer_id,
        cr.seller_id,
        cr.order_id,
        cr.created_at,
        cr.updated_at,
        buyer.full_name AS buyer_name,
        seller.full_name AS seller_name,
        stores.name AS store_name
      FROM chat_rooms cr
      INNER JOIN users buyer ON cr.buyer_id = buyer.id
      INNER JOIN users seller ON cr.seller_id = seller.id
      LEFT JOIN stores ON seller.id = stores.user_id
      WHERE cr.id = $1
    `;

    const result = await this.db.query(query, [roomId]);
    return result.rows.length > 0 ? result.rows[0] : null;
  }

  async createRoom(params: CreateRoomParams): Promise<ChatRoomData> {
    const existingRoom = await this.getRoomByParticipants(
      params.buyer_id,
      params.seller_id
    );

    if (existingRoom) {
      return existingRoom;
    }

    const query = `
      INSERT INTO chat_rooms (buyer_id, seller_id, order_id)
      VALUES ($1, $2, $3)
      RETURNING id, buyer_id, seller_id, order_id, created_at, updated_at
    `;

    const result = await this.db.query(query, [
      params.buyer_id,
      params.seller_id,
      params.order_id || null,
    ]);

    return (await this.getRoomById(result.rows[0].id))!;
  }

  async updateLastMessage(roomId: number): Promise<void> {
    const query = `
      UPDATE chat_rooms
      SET updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
    `;

    await this.db.query(query, [roomId]);
  }

  async deleteRoom(roomId: number): Promise<void> {
    const query = `DELETE FROM chat_rooms WHERE id = $1`;
    await this.db.query(query, [roomId]);
  }
}

export { ChatRoom, ChatRoomData, CreateRoomParams };
