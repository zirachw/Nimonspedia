import { Server, Socket } from "socket.io";
import { AuctionModel } from "../models/Auction.js";

/**
 * Auction WebSocket Handler
 * Implements real-time auction bidding with automatic countdown
 */

interface BidData {
  auctionId: number;
  amount: number;
}

// Store active auction countdowns
const activeCountdowns = new Map<number, NodeJS.Timeout>();

export async function handleAuctionBid(
  socket: Socket,
  data: BidData,
  io: Server
): Promise<void> {
  const user = socket.data.user;
  const { auctionId, amount } = data;

  try {
    console.log(`[Auction] Bid from user ${user.id} on auction ${auctionId}: $${amount}`);

    // Place bid using model
    const result = await AuctionModel.placeBid(auctionId, user.id, amount);

    if (!result.success) {
      socket.emit("auction:error", {
        auctionId,
        error: result.error,
      });
      return;
    }

    const auction = result.auction!;

    // Broadcast to all users in auction room
    const roomId = `auction:${auctionId}`;
    io.to(roomId).emit("auction:update", {
      auctionId,
      currentPrice: auction.current_price,
      highestBidderId: auction.highest_bidder_id,
      highestBidderName: auction.highest_bidder_name,
      bidCount: auction.bid_count,
      timestamp: new Date().toISOString(),
    });

    // Confirm to sender
    socket.emit("auction:bid_success", {
      auctionId,
      amount: auction.current_price,
      timestamp: new Date().toISOString(),
    });

    // Reset/start countdown for this auction
    resetCountdown(auctionId, io);

    console.log(`[Auction] Bid placed successfully on auction ${auctionId}`);

  } catch (error) {
    console.error(`[Auction] Bid error:`, error);
    
    socket.emit("auction:error", {
      auctionId,
      error: error instanceof Error ? error.message : "Failed to place bid",
    });
  }
}

/**
 * Reset countdown timer for an auction
 * Starts a 15-second timer that auto-ends the auction if no new bids
 */
function resetCountdown(auctionId: number, io: Server): void {
  // Clear existing countdown
  if (activeCountdowns.has(auctionId)) {
    clearTimeout(activeCountdowns.get(auctionId)!);
  }

  // Start new 15-second countdown
  const timeout = setTimeout(async () => {
    console.log(`[Auction] Countdown expired for auction ${auctionId}`);
    await endAuction(auctionId, io);
    activeCountdowns.delete(auctionId);
  }, 15000);

  activeCountdowns.set(auctionId, timeout);

  // Broadcast countdown start to room
  io.to(`auction:${auctionId}`).emit("auction:countdown", {
    auctionId,
    secondsRemaining: 15,
    timestamp: new Date().toISOString(),
  });
}

/**
 * Background job to check auction end times
 * Runs every 5 seconds to end auctions that have reached their end_time
 */
export function startAuctionCountdownChecker(io: Server): NodeJS.Timeout {
  const interval = setInterval(async () => {
    try {
      // Check for auctions ending soon
      const endingSoon = await AuctionModel.findEndingSoon();
      
      for (const auction of endingSoon) {
        console.log(`[Auction] Auction ${auction.id} ending soon`);
        
        // Notify room
        io.to(`auction:${auction.id}`).emit("auction:ending_soon", {
          auctionId: auction.id,
          secondsRemaining: Math.max(0, Math.floor((new Date(auction.end_time).getTime() - Date.now()) / 1000)),
          timestamp: new Date().toISOString(),
        });
      }
      
    } catch (error) {
      console.error("[Auction] Countdown checker error:", error);
    }
  }, 5000); // Check every 5 seconds

  console.log("[Auction] Countdown checker started (every 5 seconds)");
  
  return interval;
}

/**
 * End auction and process payment
 */
async function endAuction(auctionId: number, io: Server): Promise<void> {
  try {
    console.log(`[Auction] Ending auction ${auctionId}`);
    
    const result = await AuctionModel.endAuction(auctionId);
    
    if (!result.success) {
      console.error(`[Auction] Failed to end auction ${auctionId}:`, result.error);
      return;
    }

    // Fetch final auction state
    const auction = await AuctionModel.findById(auctionId);
    
    if (!auction) {
      console.error(`[Auction] Auction ${auctionId} not found after ending`);
      return;
    }

    // Broadcast to all users in room
    io.to(`auction:${auctionId}`).emit("auction:ended", {
      auctionId,
      status: auction.status,
      finalPrice: auction.current_price,
      winnerId: auction.highest_bidder_id,
      winnerName: auction.highest_bidder_name,
      timestamp: new Date().toISOString(),
    });

    console.log(`[Auction] Auction ${auctionId} ended successfully`);
    
  } catch (error) {
    console.error(`[Auction] Error ending auction ${auctionId}:`, error);
  }
}

