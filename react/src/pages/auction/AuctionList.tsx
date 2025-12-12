import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import Layout from '@/components/Layout';
import AuctionCard from '@/components/auction/AuctionCard';
import AuctionCardSkeleton from '@/components/auction/AuctionCardSkeleton';
import AuctionFilterSidebar from '@/components/auction/AuctionFilterSidebar';
import Pagination from '@/components/ui/Pagination';
import api from '@/services/api';
import type { Auction, PaginatedResponse } from '@/types/auction';
import { io } from 'socket.io-client';
import type { Socket } from 'socket.io-client';

interface Category {
  id: number;
  name: string;
}

export default function AuctionList() {
  const { user, featureFlags, refreshFeatureFlags } = useAuth();
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [activeTab, setActiveTab] = useState<'active' | 'scheduled' | 'ended'>('active');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'current_price' | 'start_time' | 'end_time' | 'quantity' | 'bidder_count'>('current_price');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const getSortOptions = () => {
    if (activeTab === 'scheduled') {
      return [
        { value: 'start_time', label: 'Start Time' },
        { value: 'current_price', label: 'Highest Bid' },
        { value: 'quantity', label: 'Quantity' },
        { value: 'bidder_count', label: 'Bidders' }
      ];
    }
    if (activeTab === 'active') {
      return [
        { value: 'end_time', label: 'End Time' },
        { value: 'current_price', label: 'Highest Bid' },
        { value: 'quantity', label: 'Quantity' },
        { value: 'bidder_count', label: 'Bidders' }
      ];
    }
    return [
      { value: 'current_price', label: 'Highest Bid' },
      { value: 'quantity', label: 'Quantity' },
      { value: 'bidder_count', label: 'Bidders' }
    ];
  };

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await api.get<{ success: boolean; categories: Category[] }>('/api/categories?ajax=1');
        setCategories(response.data.categories);
      } catch (error) {
        console.error('Failed to fetch categories:', error);
      }
    };
    fetchCategories();
  }, []);

  const fetchAuctions = useCallback(async () => {
    try {
      setLoading(true);
      const params: any = {
        page: currentPage,
        limit: 12,
        status: activeTab,
      };

      if (searchQuery) params.search = searchQuery;

      const response = await api.get<PaginatedResponse<Auction>>('/api/auctions', { params });
      let data = response.data.data;

      if (categoryFilter !== 'all') {
        data = data.filter(auction =>
          auction.product_categories.some(cat => cat.toLowerCase() === categoryFilter.toLowerCase())
        );
      }

      data.sort((a, b) => {
        if (sortBy === 'current_price') {
          return sortOrder === 'desc' ? a.current_price - b.current_price : b.current_price - a.current_price;
        }

        if (sortBy === 'start_time') {
          const aTime = new Date(a.start_time).getTime();
          const bTime = new Date(b.start_time).getTime();
          return sortOrder === 'desc' ? aTime - bTime : bTime - aTime;
        }

        if (sortBy === 'end_time') {
          const aTime = new Date(a.end_time).getTime();
          const bTime = new Date(b.end_time).getTime();
          return sortOrder === 'desc' ? aTime - bTime : bTime - aTime;
        }

        if (sortBy === 'quantity') {
          return sortOrder === 'desc' ? a.quantity - b.quantity : b.quantity - a.quantity;
        }

        if (sortBy === 'bidder_count') {
          return sortOrder === 'desc' ? a.bidder_count - b.bidder_count : b.bidder_count - a.bidder_count;
        }

        return 0;
      });

      setAuctions(data);
      setTotalPages(response.data.pagination.totalPages);
    } catch (error) {
      console.error('Failed to fetch auctions:', error);
    } finally {
      setLoading(false);
    }
  }, [currentPage, activeTab, searchQuery, categoryFilter, sortBy, sortOrder]);

  useEffect(() => {
    const socket: Socket = io('http://localhost/auction', {
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      console.log('[AuctionList] Connected to auction namespace');
    });

    socket.on('auction:created', fetchAuctions);
    socket.onAny((eventName: string) => {
      if (eventName.endsWith(':activated') || eventName.endsWith(':ended') || eventName.endsWith(':cancelled')) {
        fetchAuctions();
      }
    });

    return () => {
      socket.off('auction:created', fetchAuctions);
      socket.offAny();
      socket.disconnect();
    };
  }, [fetchAuctions]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, categoryFilter, sortBy, sortOrder, activeTab]);

  useEffect(() => {
    fetchAuctions();
  }, [fetchAuctions]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentPage]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refreshFeatureFlags();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [refreshFeatureFlags]);

  const handleTabChange = useCallback((tab: 'active' | 'scheduled' | 'ended') => {
    setActiveTab(tab);
    setCurrentPage(1);
    if (tab === 'scheduled') {
      setSortBy('start_time');
    } else if (tab === 'active') {
      setSortBy('end_time');
    } else {
      setSortBy('current_price');
    }
  }, []);

  if (!featureFlags) {
    return (
      <Layout>
        <div className="mb-6">
          <div className="h-10 bg-gray-200 rounded w-48 mb-6 animate-pulse"></div>
          <div className="border-b border-gray-200 mb-6">
            <nav className="flex gap-8">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="pb-4 px-1">
                  <div className="h-6 bg-gray-200 rounded w-32 animate-pulse"></div>
                </div>
              ))}
            </nav>
          </div>
        </div>
        <div className="grid grid-cols-1 min-[1024px]:grid-cols-[1fr_320px] gap-6">
          <div className="grid grid-cols-1 min-[500px]:grid-cols-2 min-[769px]:grid-cols-3 min-[1280px]:grid-cols-4 gap-6">
            {Array.from({ length: 12 }).map((_, i) => (
              <AuctionCardSkeleton key={i} />
            ))}
          </div>
          <div className="bg-white rounded-lg shadow-sm p-4 h-fit">
            <div className="h-6 bg-gray-200 rounded w-32 mb-4 animate-pulse"></div>
            <div className="space-y-4">
              <div className="h-10 bg-gray-200 rounded animate-pulse"></div>
              <div className="h-10 bg-gray-200 rounded animate-pulse"></div>
              <div className="h-10 bg-gray-200 rounded animate-pulse"></div>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  if (!user) {
    window.location.href = '/login';
    return null;
  }

  if (!featureFlags.auction_enabled) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <div className="text-center max-w-md mx-auto px-4">
          <div className="text-6xl mb-4 max-[768px]:text-5xl">🔒</div>
          <h2 className="text-2xl font-semibold text-gray-700 mb-2 max-[768px]:text-xl">Auction Feature Disabled</h2>
          <p className="text-gray-500 max-[768px]:text-sm">The auction feature is currently unavailable.</p>
        </div>
      </div>
    );
  }

  return (
    <Layout>
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-6 max-[768px]:text-2xl">Auction List</h1>

        <div className="border-b border-gray-200 mb-6 overflow-x-auto">
          <nav className="flex gap-8 min-w-max max-[768px]:gap-4">
            <button
              onClick={() => handleTabChange('active')}
              className={`pb-4 px-1 border-b-2 font-medium transition-all duration-300 whitespace-nowrap max-[768px]:text-sm ${
                activeTab === 'active'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Active Auctions
            </button>
            <button
              onClick={() => handleTabChange('scheduled')}
              className={`pb-4 px-1 border-b-2 font-medium transition-all duration-300 whitespace-nowrap max-[768px]:text-sm ${
                activeTab === 'scheduled'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Upcoming Auctions
            </button>
            <button
              onClick={() => handleTabChange('ended')}
              className={`pb-4 px-1 border-b-2 font-medium transition-all duration-300 whitespace-nowrap max-[768px]:text-sm ${
                activeTab === 'ended'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Ended Auctions
            </button>
          </nav>
        </div>
      </div>

      <div className="grid grid-cols-1 min-[1024px]:grid-cols-[1fr_320px] gap-6">
        <div>
          {loading ? (
            <div className="grid grid-cols-1 min-[500px]:grid-cols-2 min-[769px]:grid-cols-3 min-[1280px]:grid-cols-4 gap-6">
              {Array.from({ length: 12 }).map((_, i) => (
                <AuctionCardSkeleton key={i} />
              ))}
            </div>
          ) : auctions.length === 0 ? (
            <div className="text-center py-20">
              <div className="text-6xl mb-4 max-[768px]:text-5xl">🎯</div>
              <h2 className="text-2xl font-semibold text-gray-700 mb-2 max-[768px]:text-xl">No auctions</h2>
              <p className="text-gray-500 max-[768px]:text-sm">
                {searchQuery || categoryFilter !== 'all'
                  ? 'No auctions found matching your filters'
                  : 'No auctions available at this time'}
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 min-[500px]:grid-cols-2 min-[769px]:grid-cols-3 min-[1280px]:grid-cols-4 gap-6">
                {auctions.map((auction) => (
                  <AuctionCard key={auction.auction_id} auction={auction} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-8">
                  <Pagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={setCurrentPage}
                  />
                </div>
              )}
            </>
          )}
        </div>

        <AuctionFilterSidebar
          search={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder="Search auctions or stores..."
          categoryFilter={categoryFilter}
          onCategoryChange={setCategoryFilter}
          categoryOptions={[
            { value: 'all', label: 'All Categories' },
            ...categories.map(cat => ({ value: cat.name, label: cat.name }))
          ]}
          sortBy={sortBy}
          onSortByChange={(value) => setSortBy(value as typeof sortBy)}
          sortOrder={sortOrder}
          onSortOrderToggle={() => setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc')}
          sortOptions={getSortOptions()}
        />
      </div>
    </Layout>
  );
}
