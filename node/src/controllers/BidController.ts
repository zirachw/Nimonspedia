import { BidModel } from "../models/Bid.js";
import { AuctionModel } from "../models/Auction.js";
import { RedisService } from "../services/RedisService.js";
import { FeatureFlag } from "../models/FeatureFlag.js";
import { BadRequestError, ForbiddenError } from "../utils/errors.js";

interface PlaceBidData {
  auction_id: number;
  bidder_id: number;
  bid_amount: number;
}

interface BidResult {
  bid: any;
  updatedAuction: any;
  bids: any[];
  previousWinnerId: number | null;
}

export class BidController {
  private bidModel: BidModel;
  private auctionModel: AuctionModel;
  private redis: RedisService;
  private featureFlag: FeatureFlag;

  constructor() {
    this.bidModel = new BidModel();
    this.auctionModel = new AuctionModel();
    this.redis = RedisService.getInstance();
    this.featureFlag = new FeatureFlag();
  }

  async placeBid(data: PlaceBidData): Promise<BidResult> {
    const { auction_id, bidder_id, bid_amount } = data;

    const effectiveFlags = await this.featureFlag.getEffectiveFlags(bidder_id);
    if (!effectiveFlags.auction_enabled) {
      throw new ForbiddenError("Auction feature is disabled");
    }

    const lockKey = `auction_lock:${auction_id}`;
    const lock = await this.redis.set(lockKey, "1", 5, "NX");

    if (!lock) {
      throw new BadRequestError("Another bid is being processed");
    }

    try {
      const auction = await this.auctionModel.getById(auction_id);
      if (!auction) {
        throw new BadRequestError("Auction not found");
      }

      if (auction.status !== "active") {
        throw new BadRequestError("Auction is not active");
      }

      if (auction.seller_id === bidder_id) {
        throw new BadRequestError("Seller cannot bid on own auction");
      }

      const previousWinnerId = auction.winner_id;

      const bid = await this.bidModel.createBid({
        auction_id,
        bidder_id,
        bid_amount,
      });

      const updatedAuction = await this.auctionModel.getById(auction_id);
      const bids = await this.bidModel.getBidsByAuction(auction_id);

      return {
        bid,
        updatedAuction,
        bids,
        previousWinnerId,
      };
    } finally {
      await this.redis.del(lockKey);
    }
  }

  async getBidsByAuction(auctionId: number) {
    return await this.bidModel.getBidsByAuction(auctionId);
  }
}
