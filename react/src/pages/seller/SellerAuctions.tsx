import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import Layout from '@/components/Layout';
import AuctionCard from '@/components/auction/AuctionCard';
import AuctionCardSkeleton from '@/components/auction/AuctionCardSkeleton';
import AuctionFilterSidebar from '@/components/auction/AuctionFilterSidebar';
import Toast from '@/components/ui/Toast';
import Modal from '@/components/ui/Modal';
import api from '@/services/api';
import type { Auction } from '@/types/auction';
import axios from 'axios';
import { io } from 'socket.io-client';
import type { Socket } from 'socket.io-client';

interface Product {
  id: number;
  name: string;
  price: number;
  stock: number;
  image_path: string | null;
  description: string;
}

interface ProductsResponse {
  success: boolean;
  products: Product[];
}

interface AuctionsResponse {
  success: boolean;
  data: Auction[];
}

export default function SellerAuctions() {
  const { featureFlags, refreshFeatureFlags } = useAuth();
  const [activeTab, setActiveTab] = useState<'history' | 'add'>('history');

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refreshFeatureFlags();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [refreshFeatureFlags]);

  if (!featureFlags) {
    return (
      <Layout>
        <div className="mb-6">
          <div className="h-10 bg-gray-200 rounded w-48 mb-6 animate-pulse"></div>
          <div className="border-b border-gray-200 mb-6">
            <nav className="flex gap-8">
              {Array.from({ length: 2 }).map((_, i) => (
                <div key={i} className="pb-4 px-1">
                  <div className="h-6 bg-gray-200 rounded w-32 animate-pulse"></div>
                </div>
              ))}
            </nav>
          </div>
        </div>
        <div className="grid grid-cols-1 min-[1024px]:grid-cols-[1fr_380px] gap-6">
          <div className="grid grid-cols-1 min-[769px]:grid-cols-2 min-[1024px]:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="bg-white rounded-lg shadow-sm overflow-hidden">
                <div className="aspect-square bg-gray-200 animate-pulse"></div>
                <div className="p-4 space-y-2">
                  <div className="h-5 bg-gray-200 rounded w-3/4 animate-pulse"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/2 animate-pulse"></div>
                </div>
              </div>
            ))}
          </div>
          <div className="bg-white rounded-lg shadow-sm p-4 h-fit">
            <div className="h-6 bg-gray-200 rounded w-32 mb-4 animate-pulse"></div>
            <div className="space-y-4">
              <div className="h-10 bg-gray-200 rounded animate-pulse"></div>
              <div className="h-10 bg-gray-200 rounded animate-pulse"></div>
            </div>
          </div>
        </div>
      </Layout>
    );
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
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-6 max-[768px]:text-2xl">My Auctions</h1>

        <div className="border-b border-gray-200 mb-6">
          <nav className="flex gap-8 max-[768px]:gap-4">
            <button
              onClick={() => setActiveTab('history')}
              className={`pb-4 px-1 border-b-2 font-medium transition-all duration-300 whitespace-nowrap max-[768px]:text-sm ${
                activeTab === 'history'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Auction History
            </button>
            <button
              onClick={() => setActiveTab('add')}
              className={`pb-4 px-1 border-b-2 font-medium transition-all duration-300 whitespace-nowrap max-[768px]:text-sm ${
                activeTab === 'add'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Add New Auction
            </button>
          </nav>
        </div>
      </div>

      {activeTab === 'history' ? <AuctionHistoryTab /> : <AddNewAuctionTab />}
    </Layout>
  );
}

function AuctionHistoryTab() {
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [allAuctions, setAllAuctions] = useState<Auction[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'scheduled' | 'active' | 'ended' | 'cancelled'>('all');
  const [sortBy, setSortBy] = useState<'current_price' | 'start_time' | 'quantity' | 'bidder_count'>('start_time');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [toastMessage, setToastMessage] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [auctionToCancel, setAuctionToCancel] = useState<Auction | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const ITEMS_PER_PAGE = 12;

  const fetchAuctions = useCallback(async (reset = false) => {
    try {
      if (reset) {
        setLoading(true);
        setPage(1);
        setHasMore(true);
      }
      const response = await api.get<AuctionsResponse>('/api/auctions/seller');
      setAllAuctions(response.data.data);
      if (reset) {
        setAuctions(response.data.data.slice(0, ITEMS_PER_PAGE));
        setHasMore(response.data.data.length > ITEMS_PER_PAGE);
      }
    } catch (error) {
      console.error('Failed to fetch auctions:', error);
    } finally {
      if (reset) {
        setLoading(false);
      }
    }
  }, []);

  const handleCancelAuction = async () => {
    if (!auctionToCancel) return;

    try {
      setCancelling(true);
      await api.delete(`/api/auctions/${auctionToCancel.auction_id}`);
      setToastMessage({ message: 'Auction cancelled successfully', type: 'success' });
      setShowCancelModal(false);
      setAuctionToCancel(null);
      fetchAuctions(true);
    } catch (error) {
      if (axios.isAxiosError(error)) {
        setToastMessage({ message: error.response?.data?.error || 'Failed to cancel auction', type: 'error' });
      }
    } finally {
      setCancelling(false);
    }
  };

  useEffect(() => {
    fetchAuctions(true);
  }, [fetchAuctions]);

  useEffect(() => {
    setPage(1);
    const filtered = allAuctions
      .filter((auction) => {
        const matchesSearch = auction.product_name.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesStatus = statusFilter === 'all' || auction.status === statusFilter;
        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => {
        if (sortBy === 'current_price') {
          return sortOrder === 'desc' ? a.current_price - b.current_price : b.current_price - a.current_price;
        }
        if (sortBy === 'start_time') {
          const aTime = new Date(a.start_time).getTime();
          const bTime = new Date(b.start_time).getTime();
          return sortOrder === 'desc' ? aTime - bTime : bTime - aTime;
        }
        if (sortBy === 'quantity') {
          return sortOrder === 'desc' ? a.quantity - b.quantity : b.quantity - a.quantity;
        }
        if (sortBy === 'bidder_count') {
          return sortOrder === 'desc' ? a.bidder_count - b.bidder_count : b.bidder_count - a.bidder_count;
        }
        const aTime = new Date(a.start_time).getTime();
        const bTime = new Date(b.start_time).getTime();
        return sortOrder === 'desc' ? aTime - bTime : bTime - aTime;
      });

    setAuctions(filtered.slice(0, ITEMS_PER_PAGE));
    setHasMore(filtered.length > ITEMS_PER_PAGE);
  }, [searchQuery, statusFilter, sortBy, sortOrder, allAuctions]);

  const loadMore = useCallback(() => {
    if (loadingMore || !hasMore) return;

    setLoadingMore(true);
    setTimeout(() => {
      const filtered = allAuctions
        .filter((auction) => {
          const matchesSearch = auction.product_name.toLowerCase().includes(searchQuery.toLowerCase());
          const matchesStatus = statusFilter === 'all' || auction.status === statusFilter;
          return matchesSearch && matchesStatus;
        })
        .sort((a, b) => {
          if (sortBy === 'current_price') {
            return sortOrder === 'desc' ? a.current_price - b.current_price : b.current_price - a.current_price;
          }
          if (sortBy === 'start_time') {
            const aTime = new Date(a.start_time).getTime();
            const bTime = new Date(b.start_time).getTime();
            return sortOrder === 'desc' ? aTime - bTime : bTime - aTime;
          }
          if (sortBy === 'quantity') {
            return sortOrder === 'desc' ? a.quantity - b.quantity : b.quantity - a.quantity;
          }
          if (sortBy === 'bidder_count') {
            return sortOrder === 'desc' ? a.bidder_count - b.bidder_count : b.bidder_count - a.bidder_count;
          }
          const aTime = new Date(a.start_time).getTime();
          const bTime = new Date(b.start_time).getTime();
          return sortOrder === 'desc' ? aTime - bTime : bTime - aTime;
        });

      const nextPage = page + 1;
      const nextItems = filtered.slice(0, nextPage * ITEMS_PER_PAGE);
      setAuctions(nextItems);
      setPage(nextPage);
      setHasMore(filtered.length > nextPage * ITEMS_PER_PAGE);
      setLoadingMore(false);
    }, 300);
  }, [loadingMore, hasMore, page, allAuctions, searchQuery, statusFilter, sortBy, sortOrder]);

  useEffect(() => {
    if (observerRef.current) {
      observerRef.current.disconnect();
    }

    observerRef.current = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && hasMore && !loadingMore) {
        loadMore();
      }
    });

    if (loadMoreRef.current) {
      observerRef.current.observe(loadMoreRef.current);
    }

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [hasMore, loadingMore, loadMore]);

  useEffect(() => {
    const socket: Socket = io('http://localhost/auction', {
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      console.log('[SellerAuctions] Connected to auction namespace');
    });

    socket.on('auction:created', () => fetchAuctions(true));
    socket.onAny((eventName: string) => {
      if (eventName.endsWith(':activated') || eventName.endsWith(':ended') || eventName.endsWith(':cancelled')) {
        fetchAuctions(true);
      }
    });

    return () => {
      socket.off('auction:created');
      socket.offAny();
      socket.disconnect();
    };
  }, [fetchAuctions]);

  return (
    <>
      {toastMessage && (
        <Toast
          message={toastMessage.message}
          type={toastMessage.type}
          onClose={() => setToastMessage(null)}
        />
      )}

      <Modal
        isOpen={showCancelModal}
        onClose={() => {
          setShowCancelModal(false);
          setAuctionToCancel(null);
        }}
        title="Cancel Auction"
        size="sm"
        footer={
          <>
            <button
              onClick={() => {
                setShowCancelModal(false);
                setAuctionToCancel(null);
              }}
              disabled={cancelling}
              className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              No, Keep It
            </button>
            <button
              onClick={handleCancelAuction}
              disabled={cancelling}
              className="px-4 py-2 bg-red-500 text-white rounded-md hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {cancelling ? 'Cancelling...' : 'Yes, Cancel Auction'}
            </button>
          </>
        }
      >
        <p className="text-gray-600">
          Are you sure you want to cancel this auction?
        </p>
        <p className="text-sm text-gray-500 mt-2">
          This action cannot be undone.
        </p>
      </Modal>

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
            <div className="text-6xl mb-4">📦</div>
            <h2 className="text-2xl font-semibold text-gray-700 mb-2">No auctions found</h2>
            <p className="text-gray-500">
              {searchQuery || statusFilter !== 'all'
                ? 'Try adjusting your filters'
                : 'Create your first auction to get started'}
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 min-[500px]:grid-cols-2 min-[769px]:grid-cols-3 min-[1280px]:grid-cols-4 gap-6">
              {auctions.map((auction) => (
                <AuctionCard
                  key={auction.auction_id}
                  auction={auction}
                  showStore={false}
                  onCancel={() => {
                    setAuctionToCancel(auction);
                    setShowCancelModal(true);
                  }}
                />
              ))}
            </div>
            {loadingMore && (
              <div className="grid grid-cols-1 min-[500px]:grid-cols-2 min-[769px]:grid-cols-3 min-[1280px]:grid-cols-4 gap-6 mt-6">
                {Array.from({ length: 4 }).map((_, i) => (
                  <AuctionCardSkeleton key={i} />
                ))}
              </div>
            )}
            <div ref={loadMoreRef} className="h-10" />
          </>
        )}
      </div>

        <AuctionFilterSidebar
        search={searchQuery}
        onSearchChange={setSearchQuery}
        statusFilter={statusFilter}
        onStatusChange={(value) => setStatusFilter(value as typeof statusFilter)}
        statusOptions={[
          { value: 'all', label: 'All Status' },
          { value: 'scheduled', label: 'Scheduled' },
          { value: 'active', label: 'Active' },
          { value: 'ended', label: 'Ended' },
          { value: 'cancelled', label: 'Cancelled' },
        ]}
        sortBy={sortBy}
        onSortByChange={(value) => setSortBy(value as typeof sortBy)}
        sortOrder={sortOrder}
        onSortOrderToggle={() => setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc')}
        sortOptions={[
          { value: 'current_price', label: 'Highest Bid' },
          { value: 'start_time', label: 'Start Time' },
          { value: 'quantity', label: 'Quantity' },
          { value: 'bidder_count', label: 'Bidders' },
        ]}
        />
      </div>
    </>
  );
}

function AddNewAuctionTab() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState({
    quantity: '',
    starting_price: '',
    min_increment: '',
    start_time: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [hasActiveAuction, setHasActiveAuction] = useState(false);
  const [loadingAuctions, setLoadingAuctions] = useState(true);
  const [toastMessage, setToastMessage] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    const fetchActiveAuctions = async () => {
      try {
        setLoadingAuctions(true);
        const response = await api.get<AuctionsResponse>('/api/auctions/seller');

        if (response.data && Array.isArray(response.data.data)) {
          const activeAuction = response.data.data.find(
            auction => auction.status === 'active' || auction.status === 'scheduled'
          );
          setHasActiveAuction(!!activeAuction);
        } else {
          setHasActiveAuction(false);
        }
      } catch (error) {
        console.error('Failed to fetch auctions:', error);
        setHasActiveAuction(false);
      } finally {
        setLoadingAuctions(false);
      }
    };

    fetchActiveAuctions();
  }, []);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        const response = await api.get<ProductsResponse>('/api/seller/products?ajax=1');

        if (response.data && Array.isArray(response.data.products)) {
          setProducts(response.data.products);
        } else {
          console.error('Invalid response structure:', response.data);
          setProducts([]);
        }
      } catch (error) {
        console.error('Failed to fetch products:', error);
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  const filteredProducts = products.filter((product) =>
    product.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleProductSelect = (product: Product) => {
    if (hasActiveAuction) return;

    if (selectedProduct?.id === product.id) {
      setSelectedProduct(null);
      setFormData({ quantity: '', starting_price: '', min_increment: '', start_time: '' });
    } else {
      setSelectedProduct(product);
      setFormData({ quantity: '1', starting_price: String(Math.floor(product.price)), min_increment: '1000', start_time: '' });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;

    const quantity = parseInt(formData.quantity);
    const starting_price = parseFloat(formData.starting_price);
    const min_increment = parseFloat(formData.min_increment);

    if (quantity < 1) {
      alert('Quantity must be at least 1');
      return;
    }

    if (quantity > selectedProduct.stock) {
      alert(`Quantity cannot exceed available stock (${selectedProduct.stock})`);
      return;
    }

    if (starting_price < 0) {
      alert('Starting price must be at least 0');
      return;
    }

    if (min_increment < 1) {
      alert('Minimum increment must be at least 1');
      return;
    }

    const startTime = new Date(formData.start_time);
    if (startTime <= new Date()) {
      alert('Start time must be in the future');
      return;
    }

    try {
      setSubmitting(true);
      await api.post('/api/auctions/create', {
        product_id: selectedProduct.id,
        quantity,
        starting_price,
        min_increment,
        start_time: formData.start_time,
      });

      setToastMessage({ message: 'Auction created successfully!', type: 'success' });
      setSelectedProduct(null);
      setFormData({ quantity: '', starting_price: '', min_increment: '', start_time: '' });
      setTimeout(() => window.location.reload(), 1500);
    } catch (error) {
      if (axios.isAxiosError(error)) {
        setToastMessage({ message: error.response?.data?.error || 'Failed to create auction', type: 'error' });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const formDisabled = !selectedProduct;

  return (
    <>
      {toastMessage && (
        <Toast
          message={toastMessage.message}
          type={toastMessage.type}
          onClose={() => setToastMessage(null)}
        />
      )}
      <div className="grid grid-cols-1 min-[1024px]:grid-cols-[1fr_380px] gap-6">
        <div>
        {loadingAuctions || loading ? (
          <div className="grid grid-cols-1 min-[769px]:grid-cols-2 min-[1024px]:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="bg-white rounded-lg shadow-sm overflow-hidden">
                <div className="aspect-square bg-gray-200 animate-pulse"></div>
                <div className="p-4 space-y-2">
                  <div className="h-5 bg-gray-200 rounded w-3/4 animate-pulse"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/2 animate-pulse"></div>
                  <div className="h-4 bg-gray-200 rounded w-2/3 animate-pulse"></div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-6xl mb-4">📦</div>
            <h2 className="text-2xl font-semibold text-gray-700 mb-2">No products found</h2>
            <p className="text-gray-500">Add products to your store first</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 min-[769px]:grid-cols-2 min-[1024px]:grid-cols-4 gap-4">
            {filteredProducts.map((product) => {
              const isSelected = selectedProduct?.id === product.id;
              const isDisabled = hasActiveAuction || (!isSelected && selectedProduct !== null);

              return (
                <div
                  key={product.id}
                  onClick={() => !isDisabled && handleProductSelect(product)}
                  className={`relative bg-white rounded-lg shadow-sm overflow-hidden transition-all border-2 ${
                    isSelected
                      ? 'border-primary cursor-pointer'
                      : isDisabled
                      ? 'opacity-50 border-transparent cursor-not-allowed'
                      : 'border-transparent hover:shadow-md hover:border-primary cursor-pointer'
                  }`}
                >
                  {isSelected && (
                    <div className="absolute top-2 right-2 bg-primary text-white rounded-full w-6 h-6 flex items-center justify-center z-10">
                      ✓
                    </div>
                  )}

                  <div className="aspect-square bg-gray-100">
                    <img
                      src={product.image_path || '/assets/product-placeholder.png'}
                      alt={product.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.src = '/assets/product-placeholder.png';
                      }}
                    />
                  </div>

                  <div className="p-4">
                    <h3 className="font-semibold text-sm text-gray-900 mb-1 line-clamp-2">{product.name}</h3>
                    <p className="text-[15px] font-bold text-primary mb-1">Rp {Math.floor(product.price).toLocaleString('id-ID')}</p>
                    <p className="text-[13px] text-gray-600">Stock: {product.stock}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="max-[768px]:static min-[769px]:sticky min-[769px]:top-[100px] min-[769px]:self-start h-fit space-y-4">
        <input
          type="text"
          placeholder="Search products..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          disabled={!!selectedProduct}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary text-sm bg-white disabled:bg-gray-100 disabled:cursor-not-allowed"
        />

        <div className="bg-white rounded-lg shadow-sm p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <h2 className="font-semibold text-base">Auction Details</h2>

            {hasActiveAuction ? (
              <p className="text-xs text-[#856404] p-3 bg-[--color-warning-bg] rounded-md border-2 border-[--color-warning]">
                ⚠️ You currently have active/scheduled auction
              </p>
            ) : !selectedProduct ? (
              <p className="text-xs text-[#856404] p-3 bg-[--color-warning-bg] rounded-md border-2 border-[--color-warning]">
                💡 Select a product to start creating auction
              </p>
            ) : (
              <div className="p-3 bg-[--color-warning-bg] rounded-md border-2 border-[--color-warning]">
                <p className="font-semibold text-xs mb-1 truncate text-[#856404]">{selectedProduct.name}</p>
                <p className="text-xs text-[#856404]">Available Stock: {selectedProduct.stock}</p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Quantity<span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min="1"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  disabled={formDisabled}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Start Time<span className="text-red-500">*</span>
                </label>
                <input
                  type="datetime-local"
                  value={formData.start_time}
                  onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                  disabled={formDisabled}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 text-sm"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Starting Price (Rp)<span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="0"
                step="1000"
                value={formData.starting_price}
                onChange={(e) => setFormData({ ...formData, starting_price: e.target.value })}
                disabled={formDisabled}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Minimum Increment (Rp)<span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="1"
                step="1"
                value={formData.min_increment}
                onChange={(e) => setFormData({ ...formData, min_increment: e.target.value })}
                disabled={formDisabled}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 text-sm"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedProduct(null);
                  setFormData({ quantity: '', starting_price: '', min_increment: '', start_time: '' });
                }}
                disabled={formDisabled}
                className={`px-4 py-2 border rounded-md text-sm ${
                  formDisabled
                    ? 'border-gray-300 bg-gray-100 text-gray-400 cursor-not-allowed'
                    : 'border-red-500 bg-red-500 text-white hover:bg-red-600'
                }`}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={formDisabled || submitting}
                className="px-4 py-2 bg-primary text-white rounded-md hover:bg-primary/90 disabled:bg-gray-300 disabled:cursor-not-allowed text-sm"
              >
                {submitting ? 'Creating...' : 'Add Auction'}
              </button>
            </div>
          </form>
        </div>
      </div>
      </div>
    </>
  );
}