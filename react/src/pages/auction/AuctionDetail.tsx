import { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { auctionApi } from '@/services/auctionApi';
import type { Auction, Bid } from '@/types/auction';
import { auctionSocket } from '@/services/auctionSocket';
import type { AuctionUpdateData, AuctionEndedData, AuctionCountdownData } from '@/types/auction';
import AuctionNavbar from '@/components/AuctionNavbar';

export default function AuctionDetail() {
  const { id } = useParams<{ id: string }>();
  const [auction, setAuction] = useState<Auction | null>(null);
  const [bids, setBids] = useState<Bid[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bidAmount, setBidAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [connected, setConnected] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const countdownIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!id) return;

    loadAuction();
    loadBids();
    connectWebSocket();

    return () => {
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
      }
      auctionSocket.leaveAuction(parseInt(id));
    };
  }, [id]);

  const connectWebSocket = async () => {
    try {
      await auctionSocket.connect();
      setConnected(true);
      
      auctionSocket.joinAuction(parseInt(id!));

      // Listen for auction updates
      const handleUpdate = (data: AuctionUpdateData) => {
        if (data.auctionId === parseInt(id!)) {
          setAuction((prev) => prev ? {
            ...prev,
            current_price: data.currentPrice.toString(),
            highest_bidder_id: data.highestBidderId,
            highest_bidder_name: data.highestBidderName,
            bid_count: data.bidCount.toString(),
          } : null);
          loadBids(); // Refresh bid history
        }
      };

      const handleBidSuccess = (data: { auctionId: number; amount: number }) => {
        if (data.auctionId === parseInt(id!)) {
          setSuccessMessage('✅ Your bid was placed successfully!');
          setTimeout(() => setSuccessMessage(null), 3000);
        }
      };

      const handleCountdown = (data: AuctionCountdownData) => {
        if (data.auctionId === parseInt(id!)) {
          startCountdown(data.secondsRemaining);
        }
      };

      const handleEndingSoon = (data: AuctionCountdownData) => {
        if (data.auctionId === parseInt(id!)) {
          // Flash warning
          setError(`⚠️ Auction ending in ${data.secondsRemaining} seconds!`);
          setTimeout(() => setError(null), 2000);
        }
      };

      const handleEnded = (data: AuctionEndedData) => {
        if (data.auctionId === parseInt(id!)) {
          setAuction((prev) => prev ? { ...prev, status: 'ended' } : null);
          if (countdownIntervalRef.current) {
            clearInterval(countdownIntervalRef.current);
          }
          setCountdown(null);
        }
      };

      const handleError = (data: { auctionId?: number; error: string }) => {
        if (!data.auctionId || data.auctionId === parseInt(id!)) {
          setError(data.error);
          setTimeout(() => setError(null), 5000);
        }
      };

      auctionSocket.onAuctionUpdate(handleUpdate);
      auctionSocket.onBidSuccess(handleBidSuccess);
      auctionSocket.onCountdown(handleCountdown);
      auctionSocket.onEndingSoon(handleEndingSoon);
      auctionSocket.onAuctionEnded(handleEnded);
      auctionSocket.onError(handleError);

    } catch (err) {
      console.error('WebSocket connection error:', err);
      setConnected(false);
    }
  };

  const startCountdown = (seconds: number) => {
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
    }

    setCountdown(seconds);
    
    countdownIntervalRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev === null || prev <= 0) {
          if (countdownIntervalRef.current) {
            clearInterval(countdownIntervalRef.current);
          }
          return null;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const loadAuction = async () => {
    try {
      const response = await auctionApi.getAuction(parseInt(id!));
      if (response.success) {
        setAuction(response.data);
        // Set suggested bid amount
        const currentPrice = parseFloat(response.data.current_price);
        setBidAmount(Math.ceil(currentPrice + 10000).toString());
      }
    } catch (err) {
      setError('Failed to load auction');
      console.error('Error loading auction:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadBids = async () => {
    try {
      const response = await auctionApi.getBidHistory(parseInt(id!));
      if (response.success) {
        setBids(response.data);
      }
    } catch (err) {
      console.error('Error loading bids:', err);
    }
  };

  const handlePlaceBid = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!auction || !bidAmount || !connected) return;

    const amount = parseFloat(bidAmount);
    const currentPrice = parseFloat(auction.current_price);

    if (amount <= currentPrice) {
      setError(`Bid must be higher than current price: ${formatPrice(auction.current_price)}`);
      setTimeout(() => setError(null), 3000);
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      auctionSocket.placeBid(parseInt(id!), amount);
    } catch (err: any) {
      setError(err.message || 'Failed to place bid');
      setTimeout(() => setError(null), 5000);
    } finally {
      setSubmitting(false);
    }
  };

  const formatPrice = (price: string) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(parseFloat(price));
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString('id-ID', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  };

  if (loading) {
    return (
      <>
        <AuctionNavbar />
        <div className="min-h-screen bg-[#f5f5f5] flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
          <p className="mt-4 text-gray-600">Loading auction...</p>
        </div>
      </div>
      </>
    );
  }

  if (!auction) {
    return (
      <>
        <AuctionNavbar />
        <div className="min-h-screen bg-[#f5f5f5] flex items-center justify-center">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
            <p className="text-gray-600 mb-4">Auction not found</p>
            <Link to="/auctions" className="text-[#008c4c] hover:underline font-medium">
              ← Back to Auctions
            </Link>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <AuctionNavbar />
      <div className="min-h-screen bg-[#f5f5f5]">
        {/* Header */}
        <div className="bg-white shadow-md">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center gap-4">
              <Link
                to="/auctions"
                className="text-[#6a6a6a] hover:text-[#008c4c] flex items-center gap-2 font-medium transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back
            </Link>
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-gray-900">{auction.product_name}</h1>
            </div>
            <div className={`flex items-center gap-2 px-3 py-1 rounded-full ${connected ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
              <div className={`w-2 h-2 rounded-full ${connected ? 'bg-green-500' : 'bg-red-500'}`}></div>
              <span className="text-sm font-medium">{connected ? 'Live' : 'Offline'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Messages */}
      {error && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-700">{error}</p>
          </div>
        </div>
      )}

      {successMessage && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4">
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <p className="text-green-700">{successMessage}</p>
          </div>
        </div>
      )}

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Product Info */}
          <div className="lg:col-span-2 space-y-6">
            {/* Product Image */}
            <div className="bg-white rounded-lg shadow-md overflow-hidden">
              <img
                src={auction.product_image}
                alt={auction.product_name}
                className="w-full h-96 object-cover"
                onError={(e) => {
                  e.currentTarget.src = 'https://via.placeholder.com/800x600?text=No+Image';
                }}
              />
            </div>

            {/* Product Details */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Product Description</h2>
              <div 
                className="prose max-w-none text-gray-700"
                dangerouslySetInnerHTML={{ __html: auction.product_description }}
              />

              <div className="mt-6 pt-6 border-t border-gray-200 grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Seller</p>
                  <p className="font-semibold text-gray-900">{auction.seller_name}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Store</p>
                  <p className="font-semibold text-gray-900">{auction.store_name}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Starting Price</p>
                  <p className="font-semibold text-gray-900">{formatPrice(auction.starting_price)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Auction Ends</p>
                  <p className="font-semibold text-gray-900">{formatDate(auction.end_time)}</p>
                </div>
              </div>
            </div>

            {/* Bid History */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">
                Bid History ({auction.bid_count} {parseInt(auction.bid_count) === 1 ? 'bid' : 'bids'})
              </h2>
              
              {bids.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No bids yet. Be the first to bid!</p>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {bids.map((bid, index) => (
                    <div
                      key={bid.id}
                      className={`flex items-center justify-between p-3 rounded-lg ${
                        index === 0 ? 'bg-green-50 border border-green-200' : 'bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {index === 0 && (
                          <div className="bg-green-600 text-white px-2 py-1 rounded text-xs font-bold">
                            LEADING
                          </div>
                        )}
                        <div>
                          <p className="font-semibold text-gray-900">{bid.bidder_name || 'Anonymous'}</p>
                          <p className="text-sm text-gray-600">{formatDate(bid.created_at)}</p>
                        </div>
                      </div>
                      <p className="text-lg font-bold text-green-600">{formatPrice(bid.amount)}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column - Bidding Panel */}
          <div className="lg:col-span-1">
            <div className="sticky top-8 space-y-6">
              {/* Current Price Card */}
              <div className="bg-white rounded-lg shadow-md p-6">
                <div className="text-center mb-6">
                  <p className="text-sm text-gray-600 mb-2">Current Bid</p>
                  <p className="text-4xl font-bold text-green-600">
                    {formatPrice(auction.current_price)}
                  </p>
                  {auction.highest_bidder_name && (
                    <p className="mt-2 text-sm text-gray-600">
                      by <span className="font-semibold text-purple-600">{auction.highest_bidder_name}</span>
                    </p>
                  )}
                </div>

                {/* Countdown */}
                {countdown !== null && auction.status === 'active' && (
                  <div className="bg-orange-50 border-2 border-orange-200 rounded-lg p-4 mb-6 text-center">
                    <p className="text-sm text-orange-700 mb-2 font-semibold">⏰ Countdown</p>
                    <p className="text-3xl font-bold text-orange-600">{countdown}s</p>
                    <p className="text-xs text-orange-600 mt-1">Auto-end if no new bids</p>
                  </div>
                )}

                {/* Status Badge */}
                {auction.status !== 'active' ? (
                  <div className="bg-gray-100 border border-gray-300 rounded-lg p-4 text-center">
                    <p className="text-lg font-bold text-gray-700">Auction {auction.status.toUpperCase()}</p>
                    {auction.status === 'ended' && auction.highest_bidder_name && (
                      <p className="text-sm text-gray-600 mt-2">
                        Winner: {auction.highest_bidder_name}
                      </p>
                    )}
                  </div>
                ) : (
                  <>
                    {/* Bid Form */}
                    <form onSubmit={handlePlaceBid} className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Your Bid Amount
                        </label>
                        <input
                          type="number"
                          value={bidAmount}
                          onChange={(e) => setBidAmount(e.target.value)}
                          min={parseFloat(auction.current_price) + 1}
                          step="1000"
                          className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:border-purple-500 focus:outline-none text-lg font-semibold"
                          placeholder="Enter bid amount"
                          required
                        />
                        <p className="mt-1 text-xs text-gray-500">
                          Minimum: {formatPrice((parseFloat(auction.current_price) + 1).toString())}
                        </p>
                      </div>

                      <button
                        type="submit"
                        disabled={submitting || !connected || auction.status !== 'active'}
                        className="w-full bg-purple-600 text-white py-3 rounded-lg font-bold text-lg hover:bg-purple-700 transition-colors duration-200 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                      >
                        {submitting ? (
                          <>
                            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                            Placing Bid...
                          </>
                        ) : (
                          <>
                            🔨 Place Bid
                          </>
                        )}
                      </button>
                    </form>

                    {!connected && (
                      <p className="text-xs text-red-600 text-center mt-2">
                        ⚠️ WebSocket not connected. Refresh page to reconnect.
                      </p>
                    )}
                  </>
                )}
              </div>

              {/* Info Card */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h3 className="font-semibold text-blue-900 mb-2">💡 How it works</h3>
                <ul className="text-sm text-blue-700 space-y-1">
                  <li>• Each bid resets 15s countdown</li>
                  <li>• Auction auto-ends if no bids</li>
                  <li>• Real-time updates for all users</li>
                  <li>• Winner must have sufficient balance</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    </>
  );
}

