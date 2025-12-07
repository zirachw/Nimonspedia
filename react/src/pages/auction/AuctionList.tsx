import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { auctionApi } from '@/services/auctionApi';
import type { Auction } from '@/types/auction';
import AuctionNavbar from '@/components/AuctionNavbar';

export default function AuctionList() {
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadAuctions();
    
    // Refresh every 10 seconds
    const interval = setInterval(loadAuctions, 10000);
    return () => clearInterval(interval);
  }, []);

  const loadAuctions = async () => {
    try {
      console.log('Loading auctions...');
      const response = await auctionApi.getAuctions();
      console.log('API Response:', response);
      if (response.success) {
        console.log('Auctions loaded:', response.data.length);
        setAuctions(response.data);
        setError(null);
      }
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || err.message || 'Failed to load auctions';
      setError(errorMsg);
      console.error('Error loading auctions:', err);
      console.error('Error details:', err.response);
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price: string) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(parseFloat(price));
  };

  const formatTimeRemaining = (endTime: string) => {
    const end = new Date(endTime);
    const now = new Date();
    const diff = end.getTime() - now.getTime();

    if (diff <= 0) return 'Ended';

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    if (hours > 0) return `${hours}h ${minutes}m`;
    if (minutes > 0) return `${minutes}m ${seconds}s`;
    return `${seconds}s`;
  };

  if (loading) {
    return (
      <>
        <AuctionNavbar />
        <div className="min-h-screen bg-[#f5f5f5] flex items-center justify-center">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-[#008c4c]"></div>
            <p className="mt-4 text-gray-600">Loading auctions...</p>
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
        <div className="bg-white shadow-sm border-b border-[#e0e0e0]">
          <div className="max-w-[1280px] mx-auto px-10 py-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-[#1a1a1a] mb-1">🎯 Live Auctions</h1>
                <p className="text-sm text-[#6a6a6a]">
                  Bid on exclusive products in real-time • {auctions.length} active auction{auctions.length !== 1 ? 's' : ''}
                </p>
              </div>
              <button
                onClick={loadAuctions}
                className="px-4 py-2.5 bg-[#008c4c] text-white rounded-lg hover:bg-[#007339] transition-colors duration-200 flex items-center gap-2 font-semibold shadow-sm"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Refresh
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="max-w-[1280px] mx-auto px-10 py-8">
        {error && (
          <div className="mb-6 bg-red-50 border border-red-300 rounded-lg p-4">
            <p className="text-red-700 font-medium">{error}</p>
          </div>
        )}

        {auctions.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
            <div className="text-gray-400 text-6xl mb-4">🏷️</div>
            <h2 className="text-2xl font-semibold text-[#1a1a1a] mb-2">No Active Auctions</h2>
            <p className="text-[#6a6a6a]">Check back later for new auctions!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {auctions.map((auction) => (
              <Link
                key={auction.id}
                to={`/auctions/${auction.id}`}
                className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-lg hover:-translate-y-1 transition-all duration-300 group flex flex-col"
              >
                {/* Image */}
                <div className="relative h-52 bg-gray-100 overflow-hidden">
                  <img
                    src={auction.product_image}
                    alt={auction.product_name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    onError={(e) => {
                      e.currentTarget.src = 'https://via.placeholder.com/400x300?text=No+Image';
                    }}
                  />
                  <div className="absolute top-2 right-2 bg-[#008c4c] text-white px-2 py-1 rounded text-xs font-semibold shadow-sm">
                    {auction.bid_count} {parseInt(auction.bid_count) === 1 ? 'bid' : 'bids'}
                  </div>
                </div>

                {/* Content */}
                <div className="p-3 flex-1 flex flex-col">
                  <h3 className="text-sm font-semibold text-[#1a1a1a] mb-2 line-clamp-2 leading-tight group-hover:text-[#008c4c] transition-colors">
                    {auction.product_name}
                  </h3>

                  <div className="mb-3">
                    <p className="text-xs text-[#6a6a6a] mb-1">Current Bid</p>
                    <p className="text-xl font-bold text-[#008c4c]">
                      {formatPrice(auction.current_price)}
                    </p>
                  </div>

                  <div className="space-y-1.5 text-xs mb-3 flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[#6a6a6a]">Time Left</span>
                      <span className="font-semibold text-orange-600">
                        {formatTimeRemaining(auction.end_time)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-[#6a6a6a]">Seller</span>
                      <span className="font-medium text-[#1a1a1a] truncate ml-2">{auction.seller_name}</span>
                    </div>

                    {auction.highest_bidder_name && (
                      <div className="flex items-center justify-between">
                        <span className="text-[#6a6a6a]">Leading</span>
                        <span className="font-medium text-[#008c4c] truncate ml-2">{auction.highest_bidder_name}</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-auto pt-3 border-t border-gray-200">
                    <button className="w-full bg-[#008c4c] text-white py-2 rounded-lg text-sm font-semibold hover:bg-[#007339] transition-colors duration-200">
                      Place Bid →
                    </button>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
    </>
  );
}

