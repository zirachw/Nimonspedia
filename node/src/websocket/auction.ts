import type { Server as SocketIOServer, Socket } from "socket.io";
import { AuctionController } from "../controllers/AuctionController.js";
import { BidController } from "../controllers/BidController.js";
import { PushService } from "../services/PushService.js";
import { authMiddleware } from "../websocket.js";

const AUCTION_END_TIMEOUT = parseInt(process.env.AUCTION_END_TIMEOUT || "15000", 10);
const auctionTimers = new Map<number, NodeJS.Timeout>();

let auctionController: AuctionController;
let bidController: BidController;
let pushService: PushService;
let auctionNamespaceInstance: ReturnType<SocketIOServer["of"]> | null = null;

function initServices() {
  if (!auctionController) {
    auctionController = new AuctionController();
    bidController = new BidController();
    pushService = PushService.getInstance();
  }
}

interface PlaceBidData {
  auctionId: number;
  bidAmount: number;
}

interface StopAuctionData {
  auctionId: number;
}

export function setupAuctionWebSocket(io: SocketIOServer) {
  initServices();
  const auctionNamespace = io.of("/auction");
  auctionNamespaceInstance = auctionNamespace;
  auctionNamespace.use(authMiddleware);

  auctionNamespace.on("connection", (socket: Socket) => {
    if (!socket.user) {
      socket.disconnect();
      return;
    }

    console.log(`[Auction] User ${socket.user.email} connected`);

    socket.on("auction:bid", async (data: PlaceBidData) => {
      try {
        const { auctionId, bidAmount } = data;

        if (!socket.user) {
          socket.emit("auction:error", { message: "Unauthorized" });
          return;
        }

        const result = await bidController.placeBid({
          auction_id: auctionId,
          bidder_id: socket.user.id,
          bid_amount: bidAmount,
        });

        const auction = await auctionController.getById(auctionId);

        auctionNamespace.emit(`auction:${auctionId}:update`, {
          auction: result.updatedAuction,
          bids: result.bids,
          latestBid: {
            ...result.bid,
            bidder_name: socket.user.email,
          },
        });

        if (result.previousWinnerId && result.previousWinnerId !== socket.user.id) {
          pushService
            .sendAuctionOutbidNotification(
              result.previousWinnerId,
              auction.product_name,
              bidAmount,
              `/react/auctions/${auctionId}`
            )
            .catch((error) => {
              console.error(`[Auction] Failed to send outbid notification:`, error);
            });
        }

        if (auctionTimers.has(auctionId)) {
          clearTimeout(auctionTimers.get(auctionId)!);
        }

        const timer = setTimeout(async () => {
          await endAuction(auctionId, auctionNamespace);
        }, AUCTION_END_TIMEOUT);

        auctionTimers.set(auctionId, timer);

        if (result.updatedAuction.bids && result.updatedAuction.bids.length > 0) {
          const bidderIds = [...new Set(result.updatedAuction.bids.map((bid: any) => bid.bidder_id))] as number[];
          const secondsRemaining = Math.floor(AUCTION_END_TIMEOUT / 1000);
          
          bidderIds.forEach(bidderId => {
            if (bidderId !== socket.user!.id) {
              pushService
                .sendAuctionEndingSoonNotification(
                  bidderId,
                  auction.product_name,
                  secondsRemaining,
                  `/react/auctions/${auctionId}`
                )
                .catch((error: unknown) => {
                  console.error(`[Auction] Failed to send ending soon notification:`, error);
                });
            }
          });
        }

        console.log(
          `[Auction] Bid placed: ${bidAmount} by ${socket.user.email} on auction ${auctionId}`
        );
      } catch (error: any) {
        socket.emit("auction:error", { message: error.message });
      }
    });

    socket.on("auction:stop", async (data: StopAuctionData) => {
      try {
        const { auctionId } = data;

        if (!socket.user) {
          socket.emit("auction:error", { message: "Unauthorized" });
          return;
        }

        const auction = await auctionController.getById(auctionId);

        if (auction.seller_id !== socket.user.id) {
          socket.emit("auction:error", {
            message: "Only seller can stop auction",
          });
          return;
        }

        if (auction.status !== "active") {
          socket.emit("auction:error", {
            message: "Auction is not active",
          });
          return;
        }

        if (auctionTimers.has(auctionId)) {
          clearTimeout(auctionTimers.get(auctionId)!);
        }

        await endAuction(auctionId, auctionNamespace, true);

        console.log(
          `[Auction] Auction ${auctionId} manually stopped by seller ${socket.user.email}`
        );
      } catch (error: any) {
        socket.emit("auction:error", { message: error.message });
      }
    });

    socket.on("disconnect", () => {
      console.log(`[Auction] User ${socket.user?.email} disconnected`);
    });
  });
}

export function startAuctionScheduler(io: SocketIOServer) {
  initServices();
  const auctionNamespace = io.of("/auction");

  setInterval(async () => {
    try {
      const { activated, ended } = await auctionController.processLifecycle(AUCTION_END_TIMEOUT);

      activated.forEach((id) => {
        auctionNamespace.emit(`auction:${id}:activated`, {
          auctionId: id,
        });

        console.log(`[Auction] Auction ${id} activated, waiting for first bid to start countdown`);
      });

      for (const id of ended) {
        await endAuction(id, auctionNamespace, false);
      }
    } catch (error) {
      console.error("[Auction] Error in scheduler:", error);
    }
  }, 5000);
}

async function endAuction(
  auctionId: number,
  namespace: ReturnType<SocketIOServer["of"]>,
  force: boolean = false
) {
  try {
    const auction = await auctionController.getById(auctionId);
    if (!auction || auction.status !== "active") {
      return;
    }

    if (!force) {
      const lastBidTime = await auctionController.getLastBidTime(auctionId);
      const referenceTime = lastBidTime
        ? new Date(lastBidTime).getTime()
        : new Date(auction.updated_at).getTime();

      const timeSinceLastActivity = Date.now() - referenceTime;
      if (timeSinceLastActivity < AUCTION_END_TIMEOUT) {
        return;
      }
    }

    const result = await auctionController.end(auctionId);

    if (result.success) {
      const updatedAuction = await auctionController.getById(auctionId);

      namespace.emit(`auction:${auctionId}:ended`, {
        auction: updatedAuction,
        bids: updatedAuction.bids,
      });

      auctionTimers.delete(auctionId);

      if (updatedAuction && updatedAuction.winner_id && result.orderId) {
        console.log(`[Auction] Auction ${auctionId} ended and order ${result.orderId} created`);

        pushService
          .sendAuctionWinNotification(
            updatedAuction.winner_id,
            updatedAuction.product_name,
            updatedAuction.current_price,
            `/react/auctions/${auctionId}`
          )
          .catch((error) => {
            console.error(`[Auction] Failed to send win notification:`, error);
          });
      } else {
        console.log(`[Auction] Auction ${auctionId} ended with no winner`);
      }
    }
  } catch (error) {
    console.error(`[Auction] Error ending auction ${auctionId}:`, error);
  }
}

export function emitAuctionCreated(auction: any) {
  if (auctionNamespaceInstance) {
    auctionNamespaceInstance.emit("auction:created", { auction });
  }
}

export function emitAuctionCancelled(auctionId: number) {
  if (auctionNamespaceInstance) {
    auctionNamespaceInstance.emit(`auction:${auctionId}:cancelled`, { auctionId });
  }
}
