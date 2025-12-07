import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
});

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

export interface Bid {
  id: number;
  auction_id: number;
  user_id: number;
  amount: string;
  created_at: string;
  bidder_name?: string;
  bidder_email?: string;
}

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

export const auctionApi = {
  getAuctions: async (page = 1, limit = 20): Promise<AuctionsResponse> => {
    const response = await api.get('/auctions', {
      params: { page, limit },
    });
    return response.data;
  },

  getAuction: async (id: number): Promise<AuctionResponse> => {
    const response = await api.get(`/auctions/${id}`);
    return response.data;
  },

  getBidHistory: async (id: number, limit = 50): Promise<BidsResponse> => {
    const response = await api.get(`/auctions/${id}/bids`, {
      params: { limit },
    });
    return response.data;
  },

  getUserBids: async (limit = 20): Promise<BidsResponse> => {
    const response = await api.get('/user/bids', {
      params: { limit },
    });
    return response.data;
  },
};
