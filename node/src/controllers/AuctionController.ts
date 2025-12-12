import { AuctionModel } from "../models/Auction.js";
import { BidModel } from "../models/Bid.js";
import { RedisService } from "../services/RedisService.js";
import { BadRequestError, NotFoundError, ForbiddenError } from "../utils/errors.js";

interface CreateAuctionData {
  product_id: number;
  quantity: number;
  starting_price: number;
  min_increment: number;
  start_time: Date;
}

export class AuctionController {
  private auctionModel: AuctionModel;
  private bidModel: BidModel;
  private redis: RedisService;

  constructor() {
    this.auctionModel = new AuctionModel();
    this.bidModel = new BidModel();
    this.redis = RedisService.getInstance();
  }

  async getList(status: string | undefined, page: number = 1, limit: number = 12, search: string = "") {
    if (status && !["active", "scheduled", "ended", "cancelled"].includes(status)) {
      throw new BadRequestError("Invalid status");
    }

    if (page < 1) throw new BadRequestError("Invalid page number");
    if (limit < 1 || limit > 100) throw new BadRequestError("Invalid limit");

    const validStatus = status as "active" | "scheduled" | "ended" | "cancelled" | undefined;
    return await this.auctionModel.getList(validStatus, page, limit, search);
  }

  async getById(auctionId: number) {
    if (isNaN(auctionId)) throw new BadRequestError("Invalid auction ID");

    const auction = await this.auctionModel.getById(auctionId);
    if (!auction) throw new NotFoundError("Auction not found");

    const bids = await this.bidModel.getBidsByAuction(auctionId);
    return { ...auction, bids };
  }

  async getBidsByAuction(auctionId: number) {
    if (isNaN(auctionId)) throw new BadRequestError("Invalid auction ID");
    return await this.bidModel.getBidsByAuction(auctionId);
  }

  async getSellerAuctions(sellerId: number) {
    const auctions = await this.auctionModel.getBySeller(sellerId);

    const auctionsWithBids = await Promise.all(
      auctions.map(async (auction) => {
        const bids = await this.bidModel.getBidsByAuction(auction.auction_id);
        return { ...auction, bids };
      })
    );

    return auctionsWithBids;
  }

  async create(data: CreateAuctionData, userId: number) {
    const isEnabled = await this.redis.isFeatureEnabled("auction_enabled", userId);
    if (!isEnabled) {
      throw new ForbiddenError("Auction feature is disabled");
    }

    if (
      data.product_id == null ||
      data.quantity == null ||
      data.starting_price == null ||
      data.min_increment == null ||
      !data.start_time
    ) {
      throw new BadRequestError("Missing required fields");
    }

    if (data.quantity <= 0) throw new BadRequestError("Quantity must be greater than 0");
    if (data.starting_price <= 0) throw new BadRequestError("Starting price must be greater than 0");
    if (data.min_increment <= 0) throw new BadRequestError("Minimum increment must be greater than 0");

    const now = new Date(Date.now());
    if (isNaN(data.start_time.getTime())) throw new BadRequestError("Invalid start time format");
    if (data.start_time <= now) throw new BadRequestError("Start time must be in the future");

    return await this.auctionModel.create(data, userId);
  }

  async cancel(auctionId: number, userId: number) {
    if (isNaN(auctionId)) throw new BadRequestError("Invalid auction ID");

    const success = await this.auctionModel.cancel(auctionId, userId);
    if (!success) {
      throw new BadRequestError("Cannot cancel auction (not found, not yours, or has bids)");
    }

    return true;
  }

  async processLifecycle(timeout: number) {
    return await this.auctionModel.processLifecycle(timeout);
  }

  async end(auctionId: number) {
    return await this.auctionModel.end(auctionId);
  }

  async getLastBidTime(auctionId: number) {
    return await this.auctionModel.getLastBidTime(auctionId);
  }
}
