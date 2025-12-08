import { DatabaseService } from "../services/DatabaseService.js";

export interface Auction {
  id: number;
  product_id: number;
  seller_id: number;
  starting_price: number;
  current_price: number;
  highest_bidder_id: number | null;
  start_time: Date;
  end_time: Date;
  status: 'active' | 'ended' | 'cancelled' | 'completed';
  created_at: Date;
  updated_at: Date;
}

export interface AuctionBid {
  id: number;
  auction_id: number;
  user_id: number;
  amount: number;
  created_at: Date;
}

export interface AuctionWithProduct extends Auction {
  product_name: string;
  product_image: string;
  product_description: string;
  seller_name: string;
  store_name: string;
  highest_bidder_name?: string;
  bid_count: number;
}

export class AuctionModel {
  private static db = DatabaseService.getInstance();

  /**
   * Get auction by ID with product details
   */
  static async findById(id: number): Promise<AuctionWithProduct | null> {
    const result = await this.db.query(
      `SELECT 
        a.*,
        p.name as product_name,
        p.image_path as product_image,
        p.description as product_description,
        u.full_name as seller_name,
        s.name as store_name,
        ub.full_name as highest_bidder_name,
        (SELECT COUNT(*) FROM auction_bids WHERE auction_id = a.id) as bid_count
      FROM auctions a
      JOIN products p ON a.product_id = p.id
      JOIN users u ON a.seller_id = u.id
      JOIN stores s ON p.store_id = s.id
      LEFT JOIN users ub ON a.highest_bidder_id = ub.id
      WHERE a.id = $1`,
      [id]
    );

    return result.rows[0] || null;
  }

  /**
   * Get all active auctions with pagination
   */
  static async findActive(page = 1, limit = 20): Promise<AuctionWithProduct[]> {
    const offset = (page - 1) * limit;
    
    const result = await this.db.query(
      `SELECT 
        a.*,
        p.name as product_name,
        p.image_path as product_image,
        p.description as product_description,
        u.full_name as seller_name,
        s.name as store_name,
        ub.full_name as highest_bidder_name,
        (SELECT COUNT(*) FROM auction_bids WHERE auction_id = a.id) as bid_count
      FROM auctions a
      JOIN products p ON a.product_id = p.id
      JOIN users u ON a.seller_id = u.id
      JOIN stores s ON p.store_id = s.id
      LEFT JOIN users ub ON a.highest_bidder_id = ub.id
      WHERE a.status = 'active' AND a.end_time > NOW()
      ORDER BY a.end_time ASC
      LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    return result.rows;
  }

  /**
   * Get auctions ending soon (within 15 seconds)
   */
  static async findEndingSoon(): Promise<Auction[]> {
    const result = await this.db.query(
      `SELECT * FROM auctions 
      WHERE status = 'active' 
      AND end_time <= NOW() + INTERVAL '15 seconds'
      AND end_time > NOW()
      ORDER BY end_time ASC`
    );

    return result.rows;
  }

  /**
   * Place a bid on an auction
   */
  static async placeBid(
    auctionId: number,
    userId: number,
    amount: number
  ): Promise<{ success: boolean; auction?: AuctionWithProduct; error?: string }> {
    const client = await this.db.getClient();

    try {
      await client.query('BEGIN');

      // Lock auction row for update
      const auctionResult = await client.query(
        `SELECT a.*, u.balance as user_balance
        FROM auctions a
        CROSS JOIN users u
        WHERE a.id = $1 AND u.id = $2
        FOR UPDATE OF a`,
        [auctionId, userId]
      );

      const auction = auctionResult.rows[0];

      if (!auction) {
        await client.query('ROLLBACK');
        return { success: false, error: "Auction not found" };
      }

      // Validation checks
      if (auction.status !== 'active') {
        await client.query('ROLLBACK');
        return { success: false, error: "Auction is not active" };
      }

      if (new Date(auction.end_time) <= new Date()) {
        await client.query('ROLLBACK');
        return { success: false, error: "Auction has ended" };
      }

      if (auction.seller_id === userId) {
        await client.query('ROLLBACK');
        return { success: false, error: "Cannot bid on your own auction" };
      }

      if (amount <= auction.current_price) {
        await client.query('ROLLBACK');
        return { success: false, error: `Bid must be higher than current price: $${auction.current_price}` };
      }

      if (amount > auction.user_balance) {
        await client.query('ROLLBACK');
        return { success: false, error: "Insufficient balance" };
      }

      // Update auction with new bid
      await client.query(
        `UPDATE auctions 
        SET current_price = $1, 
            highest_bidder_id = $2,
            updated_at = NOW()
        WHERE id = $3`,
        [amount, userId, auctionId]
      );

      // Record bid
      await client.query(
        `INSERT INTO auction_bids (auction_id, user_id, amount)
        VALUES ($1, $2, $3)`,
        [auctionId, userId, amount]
      );

      await client.query('COMMIT');

      // Fetch updated auction
      const updatedAuction = await this.findById(auctionId);

      return { success: true, auction: updatedAuction! };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * End auction and process payment
   */
  static async endAuction(auctionId: number): Promise<{ success: boolean; error?: string }> {
    const client = await this.db.getClient();

    try {
      await client.query('BEGIN');

      // Lock auction
      const auctionResult = await client.query(
        `SELECT * FROM auctions WHERE id = $1 FOR UPDATE`,
        [auctionId]
      );

      const auction = auctionResult.rows[0];

      if (!auction) {
        await client.query('ROLLBACK');
        return { success: false, error: "Auction not found" };
      }

      if (auction.status !== 'active') {
        await client.query('ROLLBACK');
        return { success: false, error: "Auction already ended" };
      }

      // Update auction status
      await client.query(
        `UPDATE auctions SET status = 'ended', updated_at = NOW() WHERE id = $1`,
        [auctionId]
      );

      // If there's a winner, process payment
      if (auction.highest_bidder_id) {
        // Deduct from buyer's balance
        await client.query(
          `UPDATE users 
          SET balance = balance - $1, updated_at = NOW()
          WHERE id = $2 AND balance >= $1`,
          [auction.current_price, auction.highest_bidder_id]
        );

        // Get store_id from product
        const productResult = await client.query(
          `SELECT store_id FROM products WHERE id = $1`,
          [auction.product_id]
        );

        if (productResult.rows[0]) {
          const storeId = productResult.rows[0].store_id;

          // Add to seller's store balance
          await client.query(
            `UPDATE stores 
            SET balance = balance + $1, updated_at = NOW()
            WHERE id = $2`,
            [auction.current_price, storeId]
          );

          // Reduce product stock by 1
          await client.query(
            `UPDATE products 
            SET stock = stock - 1, updated_at = NOW()
            WHERE id = $1 AND stock > 0`,
            [auction.product_id]
          );

          // Mark auction as completed
          await client.query(
            `UPDATE auctions SET status = 'completed', updated_at = NOW() WHERE id = $1`,
            [auctionId]
          );
        }
      }

      await client.query('COMMIT');
      return { success: true };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Get bid history for an auction
   */
  static async getBidHistory(auctionId: number, limit = 50): Promise<any[]> {
    const result = await this.db.query(
      `SELECT 
        ab.*,
        u.full_name as bidder_name,
        u.email as bidder_email
      FROM auction_bids ab
      JOIN users u ON ab.user_id = u.id
      WHERE ab.auction_id = $1
      ORDER BY ab.created_at DESC
      LIMIT $2`,
      [auctionId, limit]
    );

    return result.rows;
  }

  /**
   * Get user's bid history
   */
  static async getUserBids(userId: number, limit = 20): Promise<any[]> {
    const result = await this.db.query(
      `SELECT 
        ab.*,
        a.status as auction_status,
        a.current_price as auction_current_price,
        a.highest_bidder_id = ab.user_id as is_winning,
        p.name as product_name,
        p.image_path as product_image
      FROM auction_bids ab
      JOIN auctions a ON ab.auction_id = a.id
      JOIN products p ON a.product_id = p.id
      WHERE ab.user_id = $1
      ORDER BY ab.created_at DESC
      LIMIT $2`,
      [userId, limit]
    );

    return result.rows;
  }
}
