import { ChatRoomModel } from "../models/ChatRoom.js";
import { ChatMessageModel } from "../models/ChatMessage.js";
import { FeatureFlag } from "../models/FeatureFlag.js";
import { BadRequestError, NotFoundError, ForbiddenError } from "../utils/errors.js";

interface CreateRoomData {
  store_id: number;
  buyer_id: number;
}

interface CreateMessageData {
  store_id: number;
  buyer_id: number;
  sender_id: number;
  content: string;
  message_type?: "text" | "image" | "item_preview";
  product_id?: number;
}

interface RoomAccessCheck {
  userId: number;
  role: "BUYER" | "SELLER";
  buyerId: number;
  sellerId?: number;
}

export class ChatController {
  private chatRoomModel: ChatRoomModel;
  private chatMessageModel: ChatMessageModel;
  private featureFlag: FeatureFlag;

  constructor() {
    this.chatRoomModel = new ChatRoomModel();
    this.chatMessageModel = new ChatMessageModel();
    this.featureFlag = new FeatureFlag();
  }

  async getRoomsByUser(userId: number, role: "BUYER" | "SELLER", search: string = "") {
    if (role === "BUYER") {
      return await this.chatRoomModel.getRoomsByBuyer(userId, search);
    } else if (role === "SELLER") {
      return await this.chatRoomModel.getRoomsBySeller(userId, search);
    } else {
      throw new ForbiddenError("Only buyers and sellers can access chat");
    }
  }

  async createOrGetRoom(data: CreateRoomData, userId: number, role: string) {
    if (!data.store_id) {
      throw new BadRequestError("Store ID is required");
    }

    if (role !== "BUYER") {
      throw new ForbiddenError("Only buyers can create chat rooms");
    }

    return await this.chatRoomModel.createOrGetRoom(data);
  }

  async getRoomByIds(storeId: number, buyerId: number) {
    if (isNaN(storeId) || isNaN(buyerId)) {
      throw new BadRequestError("Invalid store or buyer ID");
    }

    const room = await this.chatRoomModel.getRoomByIds(storeId, buyerId);
    if (!room) {
      throw new NotFoundError("Chat room not found");
    }

    return room;
  }

  checkRoomAccess(check: RoomAccessCheck): boolean {
    if (check.role === "BUYER" && check.userId !== check.buyerId) {
      throw new ForbiddenError("Unauthorized");
    }

    if (check.role === "SELLER" && check.sellerId !== check.userId) {
      throw new ForbiddenError("Unauthorized");
    }

    return true;
  }

  async getMessages(storeId: number, buyerId: number, limit: number = 50, offset: number = 0) {
    if (isNaN(storeId) || isNaN(buyerId)) {
      throw new BadRequestError("Invalid store or buyer ID");
    }

    if (limit < 1 || limit > 100) {
      throw new BadRequestError("Invalid limit");
    }
    if (offset < 0) {
      throw new BadRequestError("Invalid offset");
    }

    return await this.chatMessageModel.getMessagesByRoom(storeId, buyerId, limit, offset);
  }

  async createMessage(data: CreateMessageData, userRole: string) {
    const { store_id, buyer_id, sender_id, content, message_type, product_id } = data;

    const effectiveFlags = await this.featureFlag.getEffectiveFlags(sender_id);
    if (!effectiveFlags.chat_enabled) {
      throw new ForbiddenError("Chat feature is disabled");
    }

    let room = await this.chatRoomModel.getRoomByIds(store_id, buyer_id);

    if (!room && userRole === "BUYER" && sender_id === buyer_id) {
      await this.chatRoomModel.createOrGetRoom({
        store_id,
        buyer_id,
      });
      room = await this.chatRoomModel.getRoomByIds(store_id, buyer_id);
    }

    if (!room) {
      throw new NotFoundError("Chat room not found");
    }

    if (userRole === "BUYER" && sender_id !== buyer_id) {
      throw new ForbiddenError("Unauthorized");
    }

    if (userRole === "SELLER" && room.seller_id !== sender_id) {
      throw new ForbiddenError("Unauthorized");
    }

    const message = await this.chatMessageModel.createMessage({
      store_id,
      buyer_id,
      sender_id,
      content,
      message_type: message_type || "text",
      product_id,
    });

    await this.chatRoomModel.updateLastMessageAt(store_id, buyer_id);

    return { message, room };
  }

  async markAsRead(storeId: number, buyerId: number, userId: number) {
    return await this.chatMessageModel.markAsRead(storeId, buyerId, userId);
  }

  async getStoresBuyerCanChat() {
    return await this.chatRoomModel.getStoresBuyerCanChat();
  }
}
