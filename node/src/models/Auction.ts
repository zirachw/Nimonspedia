import { DatabaseService } from "../services/DatabaseService.js";
import { RedisService } from "../services/RedisService.js";
import { BadRequestError, ForbiddenError, NotFoundError } from "../utils/errors.js";

export interface AuctionData {
  auction_id: number;
  product_id: number;
  quantity: number;
  starting_price: number;
  min_increment: number;
  current_price: number;
  winner_id: number | null;
  start_time: Date;
  end_time: Date | null;
  cancel_reason: string | null;
  status: "scheduled" | "active" | "ended" | "cancelled";
  created_at: Date;
  updated_at: Date;
}

export interface AuctionWithProduct extends AuctionData {
  product_name: string;
  product_image: string | null;
  product_description: string | null;
  product_categories: string[];
  store_id: number;
  store_name: string;
  store_logo: string | null;
  seller_id: number;
  bidder_count: number;
}

export interface CreateAuctionInput {
  product_id: number;
  quantity: number;
  starting_price: number;
  min_increment: number;
  start_time: Date;
}

export class AuctionModel {
  private db: DatabaseService;
  private redis: RedisService;

  constructor() {
    this.db = DatabaseService.getInstance();
    this.redis = RedisService.getInstance();
  }

  // ============================================================================
  // QUERY METHODS
  // ============================================================================

  async getById(auctionId: number): Promise<AuctionWithProduct | null> {
    const cacheKey = `auction:${auctionId}`;
    const cached = await this.redis.get(cacheKey);

    if (cached) {
      return JSON.parse(cached);
    }

    const result = await this.db.query(
      `SELECT a.*, p.name AS product_name, p.image_path AS product_image, p.description AS product_description,
              s.id AS store_id, s.name AS store_name, s.logo AS store_logo, s.user_id AS seller_id,
              (SELECT COUNT(DISTINCT bidder_id) FROM auction_bids WHERE auction_id = a.auction_id) AS bidder_count,
              COALESCE(
                (SELECT ARRAY_AGG(c.name)
                 FROM category_items ci
                 JOIN categories c ON ci.category_id = c.id
                 WHERE ci.product_id = p.id),
                ARRAY[]::TEXT[]
              ) AS product_categories
       FROM auctions a
       JOIN products p ON a.product_id = p.id
       JOIN stores s ON p.store_id = s.id
       WHERE a.auction_id = $1`,
      [auctionId]
    );

    const auction = result.rows[0] || null;

    if (auction) {
      await this.redis.set(cacheKey, JSON.stringify(auction), 60);
    }

    return auction;
  }

  async getList(
    status?: "active" | "scheduled" | "ended" | "cancelled",
    page: number = 1,
    limit: number = 12,
    search: string = ""
  ): Promise<{
    data: AuctionWithProduct[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const offset = (page - 1) * limit;
    const searchPattern = `%${search}%`;

    let whereClause = "(p.name ILIKE $1 OR s.name ILIKE $1)";
    let params: any[] = [searchPattern];

    if (status) {
      whereClause = "a.status = $1 AND (p.name ILIKE $2 OR s.name ILIKE $2)";
      params = [status, searchPattern];
    }

    const limitParam = status ? "$3" : "$2";
    const offsetParam = status ? "$4" : "$3";

    if (status) {
      params.push(limit, offset);
    } else {
      params.push(limit, offset);
    }

    const countResult = await this.db.query(
      `SELECT COUNT(*) FROM auctions a
       JOIN products p ON a.product_id = p.id
       JOIN stores s ON p.store_id = s.id
       WHERE ${whereClause}`,
      status ? [status, searchPattern] : [searchPattern]
    );
    const total = countResult.rows[0].count;

    const result = await this.db.query(
      `SELECT a.*, p.name AS product_name, p.image_path AS product_image, p.description AS product_description,
              s.id AS store_id, s.name AS store_name, s.logo AS store_logo, s.user_id AS seller_id,
              (SELECT COUNT(DISTINCT bidder_id) FROM auction_bids WHERE auction_id = a.auction_id) AS bidder_count,
              COALESCE(
                (SELECT ARRAY_AGG(c.name)
                 FROM category_items ci
                 JOIN categories c ON ci.category_id = c.id
                 WHERE ci.product_id = p.id),
                ARRAY[]::TEXT[]
              ) AS product_categories
       FROM auctions a
       JOIN products p ON a.product_id = p.id
       JOIN stores s ON p.store_id = s.id
       WHERE ${whereClause}
       ORDER BY a.created_at DESC
       LIMIT ${limitParam} OFFSET ${offsetParam}`,
      params
    );

    return {
      data: result.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getBySeller(sellerId: number): Promise<AuctionWithProduct[]> {
    const result = await this.db.query(
      `SELECT a.*, p.name AS product_name, p.image_path AS product_image, p.description AS product_description,
              s.id AS store_id, s.name AS store_name, s.logo AS store_logo, s.user_id AS seller_id,
              (SELECT COUNT(DISTINCT bidder_id) FROM auction_bids WHERE auction_id = a.auction_id) AS bidder_count,
              COALESCE(
                (SELECT ARRAY_AGG(c.name)
                 FROM category_items ci
                 JOIN categories c ON ci.category_id = c.id
                 WHERE ci.product_id = p.id),
                ARRAY[]::TEXT[]
              ) AS product_categories
       FROM auctions a
       JOIN products p ON a.product_id = p.id
       JOIN stores s ON p.store_id = s.id
       WHERE s.user_id = $1
       ORDER BY a.created_at DESC`,
      [sellerId]
    );

    return result.rows;
  }

  async getActiveAuctionIds(): Promise<number[]> {
    const cacheKey = "auctions:active:ids";
    const cached = await this.redis.get(cacheKey);

    if (cached) {
      return JSON.parse(cached);
    }

    const result = await this.db.query(
      `SELECT auction_id FROM auctions WHERE status = 'active' ORDER BY updated_at DESC`
    );

    const ids = result.rows.map((row: { auction_id: number }) => row.auction_id);
    await this.redis.set(cacheKey, JSON.stringify(ids), 10);

    return ids;
  }

  // ============================================================================
  // LIFECYCLE METHODS
  // ============================================================================

  async create(data: CreateAuctionInput, sellerId: number): Promise<AuctionData> {
    const validation = await this.validateCreation(data.product_id, sellerId);

    if (!validation.isValid) {
      if (validation.error === "Product not found") {
        throw new NotFoundError(validation.error);
      }
      if (validation.error === "You can only create auctions for your own products") {
        throw new ForbiddenError(validation.error);
      }
      throw new BadRequestError(validation.error!);
    }

    const client = await this.db.getPool().connect();
    try {
      await client.query("BEGIN");

      const stockResult = await client.query(
        `SELECT stock FROM products WHERE id = $1 FOR UPDATE`,
        [data.product_id]
      );

      const stock = stockResult.rows[0]?.stock ?? 0;
      if (stock < data.quantity) {
        throw new BadRequestError("Quantity exceeds available stock");
      }

      const result = await client.query(
        `INSERT INTO auctions (product_id, quantity, starting_price, min_increment, current_price, start_time, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
        [
          data.product_id,
          data.quantity,
          data.starting_price,
          data.min_increment,
          data.starting_price,
          data.start_time,
          "scheduled",
        ]
      );

      await client.query(`UPDATE products SET stock = stock - $1 WHERE id = $2`, [
        data.quantity,
        data.product_id,
      ]);

      await client.query("COMMIT");
      return result.rows[0];
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async cancel(auctionId: number, sellerId: number, reason?: string): Promise<boolean> {
    const client = await this.db.getPool().connect();
    try {
      await client.query("BEGIN");

      const auction = await this.getById(auctionId);
      if (!auction || auction.seller_id !== sellerId) return false;
      if (auction.status !== "scheduled" && auction.status !== "active") return false;
      if (auction.bidder_count > 0) return false;

      await client.query(
        `UPDATE auctions SET status = $1, cancel_reason = $2, updated_at = CURRENT_TIMESTAMP WHERE auction_id = $3`,
        ["cancelled", reason || null, auctionId]
      );

      await client.query(`UPDATE products SET stock = stock + $1 WHERE id = $2`, [
        auction.quantity,
        auction.product_id,
      ]);

      await client.query("COMMIT");
      await this.invalidateCache(auctionId);
      return true;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async processLifecycle(timeoutMs: number): Promise<{
    activated: number[];
    ended: number[];
  }> {
    const activated = await this.activateScheduled();
    const ended = await this.endTimedOut(timeoutMs);

    return { activated, ended };
  }

  async end(auctionId: number): Promise<{ success: boolean; orderId?: number }> {
    const client = await this.db.getPool().connect();
    try {
      await client.query("BEGIN");

      await this.redis.del(`auction:${auctionId}`);
      const auction = await this.getById(auctionId);
      if (!auction || auction.status !== "active") {
        await client.query("ROLLBACK");
        return { success: false };
      }

      await client.query(
        `UPDATE auctions SET status = $1, end_time = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE auction_id = $2`,
        ["ended", auctionId]
      );

      if (auction.bidder_count === 0) {
        await client.query(`UPDATE products SET stock = stock + $1 WHERE id = $2`, [
          auction.quantity,
          auction.product_id,
        ]);
        await client.query("COMMIT");
        await this.invalidateCache(auctionId);
        return { success: true };
      }

      if (auction.winner_id) {
        const auctionData = await client.query(
          `SELECT a.*, p.price, p.store_id FROM auctions a
           JOIN products p ON a.product_id = p.id
           WHERE a.auction_id = $1`,
          [auctionId]
        );

        const data = auctionData.rows[0];

        const orderResult = await client.query(
          `INSERT INTO orders (user_id, store_id, total_amount, status, shipping_address)
           VALUES ($1, $2, $3, $4, $5) RETURNING id`,
          [auction.winner_id, data.store_id, auction.current_price, "approved", ""]
        );

        const orderId = orderResult.rows[0].id;

        await client.query(
          `INSERT INTO order_items (order_id, product_id, quantity, price, subtotal)
           VALUES ($1, $2, $3, $4, $5)`,
          [orderId, auction.product_id, auction.quantity, auction.current_price / auction.quantity, auction.current_price]
        );

        await client.query("COMMIT");
        await this.invalidateCache(auctionId);
        return { success: true, orderId };
      }

      await client.query("COMMIT");
      await this.invalidateCache(auctionId);
      return { success: true };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  // ============================================================================
  // HELPER METHODS
  // ============================================================================

  private async validateCreation(
    productId: number,
    sellerId: number
  ): Promise<{ isValid: boolean; error?: string }> {
    const result = await this.db.query(
      `SELECT
         s.user_id AS seller_id,
         p.stock,
         EXISTS(
           SELECT 1 FROM auctions a2
           JOIN products p2 ON a2.product_id = p2.id
           JOIN stores s2 ON p2.store_id = s2.id
           WHERE s2.user_id = s.user_id AND a2.status IN ('scheduled', 'active')
         ) AS has_active_auction
       FROM products p
       JOIN stores s ON p.store_id = s.id
       WHERE p.id = $1 AND p.deleted_at IS NULL`,
      [productId]
    );

    if (!result.rows[0]) {
      return { isValid: false, error: "Product not found" };
    }

    const { seller_id, has_active_auction } = result.rows[0];

    if (seller_id !== sellerId) {
      return { isValid: false, error: "You can only create auctions for your own products" };
    }

    if (has_active_auction) {
      return { isValid: false, error: "You already have an active auction" };
    }

    return { isValid: true };
  }

  private async activateScheduled(): Promise<number[]> {
    const result = await this.db.query(
      `UPDATE auctions
       SET status = 'active', updated_at = CURRENT_TIMESTAMP
       WHERE status = 'scheduled' AND start_time <= CURRENT_TIMESTAMP
       RETURNING auction_id`
    );

    const ids = result.rows.map((row: { auction_id: number }) => row.auction_id);

    for (const id of ids) {
      await this.invalidateCache(id);
    }

    return ids;
  }

  private async endTimedOut(timeoutMs: number): Promise<number[]> {
    const timeoutThreshold = new Date(Date.now() - timeoutMs);

    const result = await this.db.query(
      `SELECT a.auction_id
       FROM auctions a
       INNER JOIN (
         SELECT auction_id, MAX(bid_time) as last_bid_time
         FROM auction_bids
         GROUP BY auction_id
       ) b ON a.auction_id = b.auction_id
       WHERE a.status = 'active'
         AND b.last_bid_time < $1`,
      [timeoutThreshold]
    );

    return result.rows.map((row: { auction_id: number }) => row.auction_id);
  }

  async getLastBidTime(auctionId: number): Promise<Date | null> {
    const result = await this.db.query(
      `SELECT MAX(bid_time) as last_bid_time FROM auction_bids WHERE auction_id = $1`,
      [auctionId]
    );

    return result.rows[0]?.last_bid_time || null;
  }

  private async invalidateCache(auctionId: number): Promise<void> {
    await this.redis.del(`auction:${auctionId}`);
    await this.redis.del("auctions:active:ids");
  }
}
