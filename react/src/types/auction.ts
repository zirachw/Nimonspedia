// Auction entity from database
export interface Auction {
    id: number;
    product_id: number;
    seller_id: number;
    starting_price: string;
    current_price: string;
    highest_bidder_id: number | null;
    start_time: string;
    end_time: string;
    status: 'active' | 'ended' | 'cancelled' | 'completed';
    created_at: string;
    updated_at: string;
    product_name: string;
    product_image: string;
    product_description: string;
    seller_name: string;
    store_name: string;
    highest_bidder_name: string | null;
    bid_count: string;
}

// Bid entity from database
export interface Bid {
    id: number;
    auction_id: number;
    user_id: number;
    amount: string;
    created_at: string;
    bidder_name?: string;
    bidder_email?: string;
}

// API Response types
export interface AuctionsResponse {
    success: boolean;
    data: Auction[];
    pagination: {
        page: number;
        limit: number;
    };
}

export interface AuctionResponse {
    success: boolean;
    data: Auction;
}

export interface BidsResponse {
    success: boolean;
    data: Bid[];
}

// WebSocket event data types
export interface AuctionUpdateData {
    auctionId: number;
    currentPrice: number;
    highestBidderId: number;
    highestBidderName: string;
    bidCount: number;
    timestamp: string;
}

export interface AuctionEndedData {
    auctionId: number;
    status: string;
    finalPrice: number;
    winnerId: number | null;
    winnerName: string | null;
    timestamp: string;
}

export interface AuctionCountdownData {
    auctionId: number;
    secondsRemaining: number;
    timestamp: string;
}

export interface AuctionErrorData {
    auctionId?: number;
    error: string;
}
