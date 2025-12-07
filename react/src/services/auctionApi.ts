import axios from 'axios';
import type {
  AuctionsResponse,
  AuctionResponse,
  BidsResponse,
} from '../types/auction';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
});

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
