import { useState, useEffect, useCallback, useMemo } from 'react';
import type { FormEvent } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '@/components/Layout';
import BidHistory from '@/components/auction/BidHistory';
import Toast from '@/components/ui/Toast';
import Breadcrumb from '@/components/ui/Breadcrumb';
import { useAuctionSocket } from '@/hooks/useAuctionSocket';
import { useAuth } from '@/context/AuthContext';
import api from '@/services/api';
import type { Auction, Bid } from '@/types/auction';

export default function AuctionDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, featureFlags, refreshFeatureFlags } = useAuth();

  const [auction, setAuction] = useState<Auction | null>(null);
  const [bids, setBids] = useState<Bid[]>([]);
  const [loading, setLoading] = useState(true);
  const [toastMessage, setToastMessage] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [bidAmount, setBidAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [bidUpdated, setBidUpdated] = useState(false);
  const [prevPrice, setPrevPrice] = useState(0);
  const [timeDisplay, setTimeDisplay] = useState('');

  const auctionId = id ? parseInt(id, 10) : null;
  const {
    isConnected,
    auctionUpdate,
    auctionEnd,
    error: socketError,
    placeBid,
  } = useAuctionSocket(auctionId);

  const fetchAuctionDetail = useCallback(async () => {
    if (!id) return;

    try {
      setLoading(true);
      const response = await api.get<{ success: boolean; data: Auction }>(`/api/auctions/${id}`);
      setAuction(response.data.data);
      setPrevPrice(response.data.data.current_price);

      const bidsResponse = await api.get<{ success: boolean; data: Bid[] }>(
        `/api/auctions/${id}/bids`
      );
      setBids(bidsResponse.data.data);
    } catch {
      setToastMessage({ message: 'Failed to load auction details', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchAuctionDetail();
  }, [fetchAuctionDetail]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refreshFeatureFlags();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [refreshFeatureFlags]);

  useEffect(() => {
    if (auctionUpdate) {
      setAuction(auctionUpdate.auction);
      setBids(auctionUpdate.bids);
      setSubmitting(false);

      const priceChanged = auctionUpdate.auction.current_price !== prevPrice;
      const hasBids = auctionUpdate.auction.bidder_count > 0;

      if (priceChanged && hasBids) {
        setBidUpdated(true);
        setPrevPrice(auctionUpdate.auction.current_price);

        const timer = setTimeout(() => setBidUpdated(false), 500);
        return () => clearTimeout(timer);
      }

      // Always update bid amount when auction updates and has bids
      if (hasBids) {
        const newMinBid = auctionUpdate.auction.current_price + auctionUpdate.auction.min_increment;
        setBidAmount(String(newMinBid));
      }
    }
  }, [auctionUpdate, prevPrice]);

  useEffect(() => {
    if (auctionEnd) {
      setAuction(auctionEnd.auction);
      setBids(auctionEnd.bids);
    }
  }, [auctionEnd]);

  useEffect(() => {
    if (socketError) {
      setToastMessage({ message: socketError, type: 'error' });
      setSubmitting(false);
    }
  }, [socketError]);

  useEffect(() => {
    if (auction && bidAmount === '') {
      if (auction.bidder_count === 0) {
        setBidAmount(String(auction.starting_price));
      } else {
        setBidAmount(String(auction.current_price + auction.min_increment));
      }
    }
  }, [auction, bidAmount]);

  useEffect(() => {
    if (!auction) return;

    const updateTime = () => {
      const now = new Date().getTime();

      if (auction.status === 'scheduled') {
        const start = new Date(auction.start_time).getTime();
        const diff = start - now;

        if (diff <= 0) {
          setTimeDisplay('Starting soon');
          return;
        }

        const formatted = new Date(auction.start_time).toLocaleString('id-ID', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit'
        });
        setTimeDisplay(`Scheduled ${formatted}`);
        return;
      }

      if (auction.status === 'ended' || auction.status === 'cancelled') {
        setTimeDisplay(auction.status === 'ended' ? 'Ended' : 'Cancelled');
        return;
      }

      if (auction.bidder_count === 0) {
        setTimeDisplay('Waiting for Bid');
        return;
      }

      const end = new Date(auction.end_time).getTime();
      const diff = end - now;

      if (diff <= 0) {
        setTimeDisplay('Ended');
        return;
      }

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setTimeDisplay(`${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, [auction]);

  const handleBidSubmit = useCallback((e: FormEvent) => {
    e.preventDefault();

    if (!auction || !user) return;

    const amount = parseInt(bidAmount, 10);

    if (isNaN(amount) || amount <= 0) {
      setToastMessage({ message: 'Invalid bid amount', type: 'error' });
      return;
    }

    const minBid = auction.bidder_count === 0
      ? auction.starting_price
      : auction.current_price + auction.min_increment;

    if (amount < minBid) {
      setToastMessage({
        message: `Minimum bid must be Rp ${minBid.toLocaleString('id-ID')}`,
        type: 'error'
      });
      return;
    }

    if (user.balance !== undefined && amount > user.balance) {
      setToastMessage({ message: 'Insufficient balance', type: 'error' });
      return;
    }

    setSubmitting(true);
    placeBid(amount);
  }, [auction, user, bidAmount, placeBid]);

  const handleCancelAuction = useCallback(async () => {
    if (!auction || !user) return;

    if (!window.confirm('Are you sure you want to cancel this auction? This action cannot be undone.')) {
      return;
    }

    try {
      setSubmitting(true);
      await api.post(`/admin/auctions/${auction.auction_id}/cancel`, {
        reason: 'Cancelled by seller'
      });
      setToastMessage({ message: 'Auction cancelled successfully', type: 'success' });
      fetchAuctionDetail();
    } catch (error) {
      setToastMessage({ message: 'Failed to cancel auction', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  }, [auction, user, fetchAuctionDetail]);

  const { isActive, canBid, canCancelAuction, imageUrl, highestBidder } = useMemo(() => {
    if (!auction) {
      return {
        isActive: false,
        isScheduled: false,
        isEnded: false,
        canBid: false,
        isSeller: false,
        canCancelAuction: false,
        imageUrl: '/assets/product-placeholder.png',
        highestBidder: null,
      };
    }

    const highestBid = bids.length > 0 ? bids[0] : null;
    const isUserSeller = user !== null && user.id === auction.seller_id;
    const hasNoBids = auction.bidder_count === 0;

    return {
      isActive: auction.status === 'active',
      isScheduled: auction.status === 'scheduled',
      isEnded: auction.status === 'ended' || auction.status === 'cancelled',
      canBid: auction.status === 'active' && user !== null && user.role !== 'ADMIN' && !isUserSeller,
      isSeller: isUserSeller,
      canCancelAuction: isUserSeller && auction.status === 'active' && hasNoBids,
      imageUrl: auction.product_image || '/assets/product-placeholder.png',
      highestBidder: highestBid,
    };
  }, [auction, user, bids]);


  if (!featureFlags) {
    return (
      <Layout>
        <div className="mb-6">
          <div className="h-8 bg-gray-200 rounded w-64 animate-pulse"></div>
        </div>
        <div className="grid grid-cols-1 min-[1200px]:grid-cols-[3fr_2fr] gap-8">
          <div>
            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className="h-64 bg-gray-200 rounded animate-pulse"></div>
            </div>
          </div>
          <div>
            <div className="h-12 bg-gray-200 rounded animate-pulse"></div>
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
      <Layout>
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="text-center max-w-md mx-auto px-4">
            <div className="text-6xl mb-4 max-[768px]:text-5xl">🔒</div>
            <h2 className="text-2xl font-semibold text-gray-700 mb-2 max-[768px]:text-xl">Auction Feature Disabled</h2>
            <p className="text-gray-500 max-[768px]:text-sm">The auction feature is currently unavailable.</p>
          </div>
        </div>
      </Layout>
    );
  }

  if (loading) {
    return (
      <Layout>
        <div className="mb-6">
          <div className="h-8 bg-gray-200 rounded w-64 animate-pulse"></div>
        </div>

        <div className="grid grid-cols-1 min-[1200px]:grid-cols-[3fr_2fr] gap-8 max-[768px]:gap-6">
          <div>
            <div className="bg-white rounded-lg shadow-sm p-6 max-[768px]:p-4 grid grid-cols-1 min-[769px]:grid-cols-[240px_1fr] gap-6 max-[768px]:gap-4 mb-12">
              <div className="w-full min-[769px]:w-60 min-[769px]:h-60 aspect-square bg-gray-200 rounded-lg animate-pulse"></div>

              <div className="flex flex-col gap-4">
                <div className="h-8 bg-gray-200 rounded w-3/4 animate-pulse"></div>

                <div className="space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-1/2 animate-pulse"></div>
                  <div className="h-4 bg-gray-200 rounded w-2/3 animate-pulse"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/2 animate-pulse"></div>
                </div>

                <div className="flex gap-2">
                  <div className="h-6 bg-gray-200 rounded w-20 animate-pulse"></div>
                  <div className="h-6 bg-gray-200 rounded w-20 animate-pulse"></div>
                </div>

                <div className="flex items-center gap-3.5 p-2">
                  <div className="w-[50px] h-[50px] rounded-full bg-gray-200 animate-pulse"></div>
                  <div className="h-5 bg-gray-200 rounded w-40 animate-pulse"></div>
                </div>
              </div>
            </div>

            <div className="mt-12">
              <div className="h-7 bg-gray-200 rounded w-48 mb-4 animate-pulse"></div>
              <div className="space-y-2">
                <div className="h-4 bg-gray-200 rounded w-full animate-pulse"></div>
                <div className="h-4 bg-gray-200 rounded w-5/6 animate-pulse"></div>
                <div className="h-4 bg-gray-200 rounded w-4/5 animate-pulse"></div>
              </div>
            </div>
          </div>

          <div className="max-[1199px]:static min-[1200px]:sticky min-[1200px]:top-[100px] min-[1200px]:self-start space-y-4">
            <div className="py-2 px-3 rounded bg-gray-200 h-12 animate-pulse"></div>
            <div className="py-2 px-3 rounded bg-gray-200 h-16 animate-pulse"></div>

            <div className="bg-white rounded-lg shadow-sm p-4">
              <div className="h-6 bg-gray-200 rounded w-24 mb-3 animate-pulse"></div>
              <div className="h-10 bg-gray-200 rounded mb-3 animate-pulse"></div>
              <div className="h-10 bg-gray-200 rounded animate-pulse"></div>
            </div>

            <div className="bg-white rounded-lg shadow-sm p-6 max-[768px]:p-4">
              <div className="h-6 bg-gray-200 rounded w-32 mb-4 animate-pulse"></div>
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3 py-2">
                    <div className="h-4 bg-gray-200 rounded w-10 animate-pulse"></div>
                    <div className="h-4 bg-gray-200 rounded flex-1 animate-pulse"></div>
                    <div className="h-4 bg-gray-200 rounded w-24 animate-pulse"></div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  if (!auction) {
    return (
      <Layout>
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="text-6xl mb-4 max-[768px]:text-5xl">🎯</div>
            <h2 className="text-2xl font-semibold text-gray-700 mb-4 max-[768px]:text-xl">Auction Not Found</h2>
            <button
              onClick={() => navigate('/auctions')}
              className="text-primary hover:text-primary-dark underline transition-colors duration-300"
            >
              Back to Auction List
            </button>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      {toastMessage && (
        <Toast
          message={toastMessage.message}
          type={toastMessage.type}
          onClose={() => setToastMessage(null)}
        />
      )}

      <Breadcrumb
        items={[
          { label: 'Auction', href: '/auctions' },
          { label: id || '' }
        ]}
      />

      <div className="grid grid-cols-1 min-[1200px]:grid-cols-[3fr_2fr] gap-8 max-[768px]:gap-6">
        <div>
          <div className="bg-white rounded-lg shadow-sm p-6 max-[768px]:p-4 grid grid-cols-1 min-[769px]:grid-cols-[240px_1fr] gap-6 max-[768px]:gap-4 mb-12">
            <div className="w-full min-[769px]:w-60 min-[769px]:h-60 aspect-square bg-gray-100 rounded-lg overflow-hidden shrink-0">
              <img
                src={imageUrl}
                alt={auction.product_name}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.src = '/assets/product-placeholder.png';
                }}
              />
            </div>

            <div className="flex flex-col gap-4">
              <h1 className="text-2xl font-bold text-gray-900 max-[768px]:text-xl">{auction.product_name}</h1>

              <div className="text-gray-700 text-sm space-y-1">
                <p><span className="font-semibold">Quantity:</span> {auction.quantity} items</p>
                <p><span className="font-semibold">Starting Price:</span> Rp {auction.starting_price.toLocaleString('id-ID')}</p>
                <p><span className="font-semibold">Minimum Increment:</span> Rp {auction.min_increment.toLocaleString('id-ID')}</p>
              </div>

              {auction.product_categories.length > 0 && (
                <div className="flex gap-1 flex-wrap">
                  {auction.product_categories.map((category, index) => (
                    <span key={index} className="bg-[rgba(180,180,180,0.75)] text-[#333] text-[11px] font-semibold px-2 py-1 rounded">
                      {category}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-2">
                <a
                  href={`/stores/${auction.store_id}`}
                  className="flex items-center gap-3.5 p-2 rounded-md w-fit hover:bg-gray-100 transition-colors no-underline"
                >
                  <img
                    src={auction.store_logo || '/assets/logo-placeholder.png'}
                    alt=""
                    className="w-[50px] h-[50px] rounded-full object-cover border-2 border-gray-300 shrink-0"
                    onError={(e) => {
                      e.currentTarget.src = '/assets/logo-placeholder.png';
                    }}
                  />
                  <span className="text-gray-900 font-bold text-base max-w-[300px] whitespace-nowrap overflow-hidden text-ellipsis">
                    {auction.store_name}
                  </span>
                </a>
              </div>
            </div>
          </div>

          <div className="mt-12">
            <h3 className="text-xl font-semibold mb-4 max-[768px]:text-lg">Product Description</h3>
            <div
              className="text-gray-700 leading-relaxed"
              dangerouslySetInnerHTML={{
                __html: auction.product_description || '<p>No description available.</p>',
              }}
            />
          </div>
        </div>

        <div className="max-[1199px]:static min-[1200px]:sticky min-[1200px]:top-[100px] min-[1200px]:self-start space-y-4">
          <div className={`py-2 px-3 rounded text-center transition-colors shadow-sm ${
            bidUpdated
              ? 'bg-green-200 text-green-700 border-2 border-green-400'
              : 'bg-gray-100 text-green-600 border-2 border-gray-300'
          }`}>
            <div className="flex items-center justify-center gap-2">
              {auction.bidder_count > 0 ? (
                <span className="text-lg font-bold">Rp {Math.floor(auction.current_price).toLocaleString('id-ID')}</span>
              ) : (
                <span className="text-sm font-bold">Rp -</span>
              )}
              {highestBidder && user?.id === highestBidder.bidder_id && (
                <span className="px-2 py-0.5 text-xs bg-blue-100 text-blue-700 rounded-full">
                  You
                </span>
              )}
            </div>
          </div>

          <div className={`text-xs font-medium py-2 px-3 rounded text-center shadow-sm ${
            auction.status === 'ended' || auction.status === 'cancelled'
              ? 'bg-red-50 text-red-700 border-2 border-red-300'
              : auction.status === 'scheduled'
              ? 'bg-yellow-50 text-yellow-700 border-2 border-yellow-300'
              : 'bg-green-100 text-primary-dark border-2 border-primary-dark'
          }`}>
            <div>{timeDisplay}</div>
            {(auction.status === 'active' || auction.status === 'ended') && (
              <div className="text-[10px] mt-1">{auction.bidder_count} bidders</div>
            )}
          </div>

          {canCancelAuction && (
            <div className="bg-white rounded-lg shadow-sm p-4">
              <h3 className="text-base font-semibold mb-3">Auction Management</h3>
              <p className="text-sm text-gray-600 mb-3">
                No bids have been placed yet. You can cancel this auction.
              </p>
              <button
                onClick={handleCancelAuction}
                disabled={submitting}
                className="w-full bg-red-600 text-white py-2.5 rounded-md font-semibold hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all text-sm"
              >
                {submitting ? 'Cancelling...' : 'Cancel Auction'}
              </button>
            </div>
          )}

          {canBid && (
            <div className="bg-white rounded-lg shadow-sm p-4">
              <h3 className="text-base font-semibold mb-3">Your Bid</h3>
              <form onSubmit={handleBidSubmit} className="space-y-3">
                <div>
                  <label htmlFor="bidAmount" className="block text-sm font-medium text-gray-700 mb-1">
                    Bid Amount (Rp)
                  </label>
                  <input
                    type="number"
                    id="bidAmount"
                    value={bidAmount}
                    onChange={(e) => setBidAmount(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary text-sm"
                    placeholder={`Min: ${(
                      auction.bidder_count === 0
                        ? auction.starting_price
                        : auction.current_price + auction.min_increment
                    ).toLocaleString('id-ID')}`}
                    disabled={submitting}
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || !isConnected}
                  className="w-full bg-primary text-white py-2.5 rounded-md font-semibold hover:bg-primary/90 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all text-sm"
                >
                  {submitting ? 'Placing Bid...' : 'Place Bid'}
                </button>
              </form>
            </div>
          )}

          {!user && isActive && (
            <div className="bg-white rounded-lg shadow-sm p-4 text-center">
              <p className="text-gray-600 mb-3 text-sm">Login to participate in auction</p>
              <a
                href="/login"
                className="inline-block bg-primary text-white px-6 py-2 rounded-md hover:bg-primary/90 transition-all text-sm"
              >
                Login
              </a>
            </div>
          )}

          <BidHistory bids={bids} currentUserId={user?.id} />
        </div>
      </div>
    </Layout>
  );
}
