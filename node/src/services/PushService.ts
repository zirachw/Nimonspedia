import webpush from "web-push";
import { DatabaseService } from "./DatabaseService.js";

export interface PushSubscriptionData {
  subscription_id?: number;
  user_id: number;
  endpoint: string;
  p256dh_key: string;
  auth_key: string;
  created_at?: Date;
}

export interface PushPreferences {
  user_id: number;
  chat_enabled: boolean;
  auction_enabled: boolean;
  order_enabled: boolean;
  updated_at?: Date;
}

export interface NotificationPayload {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  tag?: string;
  data?: {
    url?: string;
    type?: "chat" | "auction" | "order";
    [key: string]: any;
  };
}

export class PushService {
  private static instance: PushService;
  private db: DatabaseService;

  private constructor() {
    this.db = DatabaseService.getInstance();
    this.initializeWebPush();
  }

  static getInstance(): PushService {
    if (!PushService.instance) {
      PushService.instance = new PushService();
    }
    return PushService.instance;
  }

  private initializeWebPush(): void {
    const vapidPublicKey = process.env.VAPID_PUBLIC_KEY;
    const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY;
    const vapidSubject = process.env.VAPID_SUBJECT || "mailto:admin@nimonspedia.com";

    if (!vapidPublicKey || !vapidPrivateKey) {
      console.warn("[Warning]  VAPID keys not configured. Push notifications will not work.");
      console.warn("Generate keys with: npx web-push generate-vapid-keys");
      return;
    }

    webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);
    console.log("[OK] Web Push initialized with VAPID keys");
  }

  async saveSubscription(subscription: PushSubscriptionData): Promise<PushSubscriptionData> {
    const result = await this.db.query(
      `INSERT INTO push_subscriptions (user_id, endpoint, p256dh_key, auth_key)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id)
       DO UPDATE SET endpoint = $2, p256dh_key = $3, auth_key = $4, created_at = CURRENT_TIMESTAMP
       RETURNING *`,
      [subscription.user_id, subscription.endpoint, subscription.p256dh_key, subscription.auth_key]
    );

    return result.rows[0];
  }

  async removeSubscription(endpoint: string): Promise<boolean> {
    const result = await this.db.query(`DELETE FROM push_subscriptions WHERE endpoint = $1`, [endpoint]);
    return result.rowCount > 0;
  }

  async getSubscriptionsByUser(userId: number): Promise<PushSubscriptionData[]> {
    const result = await this.db.query(
      `SELECT * FROM push_subscriptions WHERE user_id = $1`,
      [userId]
    );
    return result.rows;
  }

  async getUserPreferences(userId: number): Promise<PushPreferences> {
    const result = await this.db.query(
      `SELECT * FROM push_preferences WHERE user_id = $1`,
      [userId]
    );

    if (result.rows.length === 0) {
      const defaultPrefs = await this.db.query(
        `INSERT INTO push_preferences (user_id, chat_enabled, auction_enabled, order_enabled)
         VALUES ($1, true, true, true)
         RETURNING *`,
        [userId]
      );
      return defaultPrefs.rows[0];
    }

    return result.rows[0];
  }

  async updateUserPreferences(userId: number, preferences: Partial<PushPreferences>): Promise<PushPreferences> {
    const result = await this.db.query(
      `INSERT INTO push_preferences (user_id, chat_enabled, auction_enabled, order_enabled, updated_at)
       VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
       ON CONFLICT (user_id)
       DO UPDATE SET
         chat_enabled = COALESCE($2, push_preferences.chat_enabled),
         auction_enabled = COALESCE($3, push_preferences.auction_enabled),
         order_enabled = COALESCE($4, push_preferences.order_enabled),
         updated_at = CURRENT_TIMESTAMP
       RETURNING *`,
      [userId, preferences.chat_enabled, preferences.auction_enabled, preferences.order_enabled]
    );

    return result.rows[0];
  }

  async sendNotification(
    userId: number,
    payload: NotificationPayload,
    notificationType: "chat" | "auction" | "order" = "chat"
  ): Promise<{ success: number; failed: number }> {
    const preferences = await this.getUserPreferences(userId);

    const preferenceKey = `${notificationType}_enabled` as keyof PushPreferences;
    if (!preferences[preferenceKey]) {
      console.log(`Push notification disabled for user ${userId}, type: ${notificationType}`);
      return { success: 0, failed: 0 };
    }

    const subscriptions = await this.getSubscriptionsByUser(userId);

    if (subscriptions.length === 0) {
      console.log(`No push subscriptions found for user ${userId}`);
      return { success: 0, failed: 0 };
    }

    const results = await Promise.allSettled(
      subscriptions.map((sub) => this.sendToSubscription(sub, payload))
    );

    const success = results.filter((r) => r.status === "fulfilled").length;
    const failed = results.filter((r) => r.status === "rejected").length;

    console.log(`[SEND] Push notification sent to user ${userId}: ${success} success, ${failed} failed`);

    return { success, failed };
  }

  async sendToMultipleUsers(
    userIds: number[],
    payload: NotificationPayload,
    notificationType: "chat" | "auction" | "order" = "chat"
  ): Promise<{ totalSuccess: number; totalFailed: number }> {
    const results = await Promise.allSettled(
      userIds.map((userId) => this.sendNotification(userId, payload, notificationType))
    );

    const totalSuccess = results
      .filter((r) => r.status === "fulfilled")
      .reduce((sum, r) => sum + (r as PromiseFulfilledResult<{ success: number; failed: number }>).value.success, 0);

    const totalFailed = results
      .filter((r) => r.status === "fulfilled")
      .reduce((sum, r) => sum + (r as PromiseFulfilledResult<{ success: number; failed: number }>).value.failed, 0);

    return { totalSuccess, totalFailed };
  }

  private async sendToSubscription(
    subscription: PushSubscriptionData,
    payload: NotificationPayload
  ): Promise<void> {
    const pushSubscription = {
      endpoint: subscription.endpoint,
      keys: {
        p256dh: subscription.p256dh_key,
        auth: subscription.auth_key,
      },
    };

    const notificationPayload = JSON.stringify({
      title: payload.title,
      body: payload.body,
      icon: payload.icon || "/react/vite.svg",
      badge: payload.badge, // Remove default to avoid 404
      tag: payload.tag,
      data: payload.data || {},
    });

    try {
      await webpush.sendNotification(pushSubscription, notificationPayload);
    } catch (error: any) {
      if (error.statusCode === 410 || error.statusCode === 404) {
        await this.removeSubscription(subscription.endpoint);
      }
      throw error;
    }
  }

  async sendChatNotification(
    recipientUserId: number,
    senderName: string,
    messageContent: string,
    chatRoomUrl: string
  ): Promise<{ success: number; failed: number }> {
    return this.sendNotification(
      recipientUserId,
      {
        title: `Pesan baru dari ${senderName}`,
        body: messageContent.length > 100 ? messageContent.substring(0, 97) + "..." : messageContent,
        icon: "/react/vite.svg",
        tag: `chat-${recipientUserId}-${Date.now()}`, // Unique tag to force notification
        data: {
          url: chatRoomUrl,
          type: "chat",
        },
      },
      "chat"
    );
  }

  async sendAuctionOutbidNotification(
    userId: number,
    productName: string,
    newBidAmount: number,
    auctionUrl: string
  ): Promise<{ success: number; failed: number }> {
    return this.sendNotification(
      userId,
      {
        title: "Anda Telah Di-Outbid!",
        body: `Bid Anda untuk ${productName} telah dikalahkan dengan bid Rp ${newBidAmount.toLocaleString("id-ID")}`,
        icon: "/react/vite.svg",
        tag: `auction-outbid-${userId}-${Date.now()}`, // Unique tag to force notification
        data: {
          url: auctionUrl,
          type: "auction",
        },
      },
      "auction"
    );
  }

  async sendAuctionWinNotification(
    userId: number,
    productName: string,
    winningBid: number,
    auctionUrl: string
  ): Promise<{ success: number; failed: number }> {
    return this.sendNotification(
      userId,
      {
        title: "Selamat! Anda Memenangkan Lelang",
        body: `Anda memenangkan lelang ${productName} dengan bid Rp ${winningBid.toLocaleString("id-ID")}`,
        icon: "/react/vite.svg",
        tag: `auction-win-${userId}`,
        data: {
          url: auctionUrl,
          type: "auction",
        },
      },
      "auction"
    );
  }

  async sendAuctionEndingSoonNotification(
    userId: number,
    productName: string,
    secondsRemaining: number,
    auctionUrl: string
  ): Promise<{ success: number; failed: number }> {
    return this.sendNotification(
      userId,
      {
        title: "Lelang Akan Segera Berakhir!",
        body: `Lelang ${productName} akan berakhir dalam ${secondsRemaining} detik`,
        icon: "/react/vite.svg",
        tag: `auction-ending-${userId}`,
        data: {
          url: auctionUrl,
          type: "auction",
        },
      },
      "auction"
    );
  }

  async sendOrderStatusNotification(
    userId: number,
    orderId: number,
    newStatus: string,
    orderUrl: string
  ): Promise<{ success: number; failed: number }> {
    const statusMessages: Record<string, string> = {
      approved: "pesanan Anda telah disetujui",
      rejected: "pesanan Anda ditolak",
      on_delivery: "pesanan Anda sedang dalam pengiriman",
      received: "pesanan Anda telah diterima",
    };

    const message = statusMessages[newStatus] || `status pesanan berubah menjadi ${newStatus}`;

    return this.sendNotification(
      userId,
      {
        title: "Status Pesanan Diperbarui",
        body: `Pesanan #${orderId} - ${message}`,
        icon: "/react/vite.svg",
        tag: `order-${orderId}`,
        data: {
          url: orderUrl,
          type: "order",
          orderId,
          status: newStatus,
        },
      },
      "order"
    );
  }
}
