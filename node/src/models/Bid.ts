import { DatabaseService } from "../services/DatabaseService.js";
import { RedisService } from "../services/RedisService.js";

const AUCTION_END_TIMEOUT = parseInt(process.env.AUCTION_END_TIMEOUT || "15000", 10);

export interface BidData {
  bid_id: number;
  auction_id: number;
  bidder_id: number;
  bid_amount: number;
  bid_time: Date;
  bidder_name?: string;
  bidder_email?: string;
}

export interface CreateBidInput {
  auction_id: number;
  bidder_id: number;
  bid_amount: number;
}

export class BidModel {
  private db: DatabaseService;
  private redis: RedisService;

  constructor() {
    this.db = DatabaseService.getInstance();
    this.redis = RedisService.getInstance();
  }

  async createBid(data: CreateBidInput): Promise<BidData> {
    const client = await this.db.getPool().connect();
    try {
      await client.query("BEGIN");

      const auction = await client.query(
        "SELECT * FROM auctions WHERE auction_id = $1 FOR UPDATE",
        [data.auction_id]
      );

      if (auction.rows.length === 0) {
        throw new Error("Auction not found");
      }

      const auctionData = auction.rows[0];

      if (auctionData.status !== "active") {
        throw new Error("Auction is not active");
      }

      const hasBids = auctionData.winner_id !== null;
      const minBid = hasBids
        ? auctionData.current_price + auctionData.min_increment
        : auctionData.starting_price;

      if (data.bid_amount < minBid) {
        throw new Error(`Bid must be at least ${minBid}`);
      }

      const previousWinnerId = auctionData.winner_id;
      const previousPrice = auctionData.current_price;
      const isSameUserBidding = previousWinnerId === data.bidder_id;

      const user = await client.query("SELECT balance FROM users WHERE id = $1 FOR UPDATE", [
        data.bidder_id,
      ]);

      if (user.rows.length === 0) {
        throw new Error("User not found");
      }

      const userBalance = user.rows[0].balance;
      let amountToHold = 0;

      if (isSameUserBidding) {
        amountToHold = data.bid_amount - previousPrice;
      } else {
        amountToHold = data.bid_amount;

        if (previousWinnerId) {
          await client.query("UPDATE users SET balance = balance + $1 WHERE id = $2", [
            previousPrice,
            previousWinnerId,
          ]);
        }
      }

      if (userBalance < amountToHold) {
        throw new Error("Insufficient balance");
      }

      await client.query("UPDATE users SET balance = balance - $1 WHERE id = $2", [
        amountToHold,
        data.bidder_id,
      ]);

      const result = await client.query(
        `INSERT INTO auction_bids (auction_id, bidder_id, bid_amount)
         VALUES ($1, $2, $3) RETURNING *`,
        [data.auction_id, data.bidder_id, data.bid_amount]
      );

      await client.query(
        `UPDATE auctions
         SET current_price = $1, winner_id = $2, updated_at = CURRENT_TIMESTAMP, end_time = CURRENT_TIMESTAMP + interval '${AUCTION_END_TIMEOUT} milliseconds'
         WHERE auction_id = $3`,
        [data.bid_amount, data.bidder_id, data.auction_id]
      );

      await client.query("COMMIT");

      await this.redis.del(`auction:${data.auction_id}`);
      await this.redis.del(`auction_bids:${data.auction_id}`);

      return result.rows[0];
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async getBidsByAuction(auctionId: number): Promise<BidData[]> {
    const cacheKey = `auction_bids:${auctionId}`;
    const cached = await this.redis.get(cacheKey);

    if (cached) {
      return JSON.parse(cached);
    }

    const result = await this.db.query(
      `SELECT b.*, u.full_name AS bidder_name, u.email AS bidder_email
       FROM auction_bids b
       JOIN users u ON b.bidder_id = u.id
       WHERE b.auction_id = $1
       ORDER BY b.bid_amount DESC, b.bid_time ASC`,
      [auctionId]
    );

    const bids = result.rows;

    if (bids.length > 0) {
      await this.redis.set(cacheKey, JSON.stringify(bids), 30);
    }

    return bids;
  }
}
