export interface Auction {
  auction_id: number;
  product_id: number;
  product_name: string;
  product_image?: string;
  product_description?: string;
  product_categories: string[];
  seller_id: number;
  store_id: number;
  store_name: string;
  store_logo?: string;
  quantity: number;
  starting_price: number;
  current_price: number;
  min_increment: number;
  start_time: string;
  end_time: string;
  status: 'scheduled' | 'active' | 'ended' | 'cancelled';
  winner_id?: number;
  bidder_count: number;
  created_at: string;
}

export interface Bid {
  bid_id: number;
  auction_id: number;
  bidder_id: number;
  bidder_name: string;
  bidder_email: string;
  bid_amount: number;
  bid_time: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
