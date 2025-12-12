import { Link, useNavigate } from 'react-router-dom';
import type { Auction } from '@/types/auction';
import { useState, useEffect } from 'react';
import { useAuctionSocket } from '@/hooks/useAuctionSocket';

interface AuctionCardProps {
  auction: Auction;
  onCancel?: () => void;
  showStore?: boolean;
}

export default function AuctionCard({ auction: initialAuction, onCancel, showStore = true }: AuctionCardProps) {
  const navigate = useNavigate();
  const [auction, setAuction] = useState(initialAuction);
  const imageUrl = auction.product_image || '/assets/product-placeholder.png';
  const [timeDisplay, setTimeDisplay] = useState('');
  const [bidUpdated, setBidUpdated] = useState(false);
  const [prevPrice, setPrevPrice] = useState(auction.current_price);

  const { auctionUpdate, auctionEnd, auctionActivated } = useAuctionSocket(auction.auction_id);

  useEffect(() => {
    setAuction(initialAuction);
  }, [initialAuction]);

  useEffect(() => {
    if (auctionUpdate) {
      setAuction(auctionUpdate.auction);
    }
  }, [auctionUpdate]);

  useEffect(() => {
    if (auctionEnd) {
      setAuction(auctionEnd.auction);
    }
  }, [auctionEnd]);

  useEffect(() => {
    if (auctionActivated && auctionActivated.auctionId === auction.auction_id) {
      setAuction(prev => ({ ...prev, status: 'active' }));
    }
  }, [auctionActivated, auction.auction_id]);

  useEffect(() => {
    if (auction.current_price !== prevPrice && auction.bidder_count > 0) {
      setBidUpdated(true);
      setPrevPrice(auction.current_price);
    }
  }, [auction.current_price, auction.bidder_count, prevPrice]);

  useEffect(() => {
    if (bidUpdated) {
      const timer = setTimeout(() => setBidUpdated(false), 500);
      return () => clearTimeout(timer);
    }
  }, [bidUpdated]);

  useEffect(() => {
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
  }, [auction.end_time, auction.start_time, auction.status, auction.bidder_count]);

  const cardContent = (
    <>
      <div className="relative w-full pb-[100%] overflow-hidden">
        {auction.product_categories.length > 0 && (
          <div className="absolute top-2 left-2 z-10 flex gap-1 flex-wrap">
            <span className="bg-[rgba(180,180,180,0.75)] text-[#333] text-[11px] font-semibold px-2 py-1 rounded">
              {auction.product_categories[0]}
            </span>
            {auction.product_categories.length > 1 && (
              <span className="bg-[rgba(160,160,160,0.85)] text-[#333] text-[11px] font-semibold px-1.5 py-1 rounded">
                +{auction.product_categories.length - 1}
              </span>
            )}
          </div>
        )}
        <img
          src={imageUrl}
          alt={auction.product_name}
          className="absolute top-0 left-0 w-full h-full object-cover bg-bg"
          loading="lazy"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = '/assets/product-placeholder.png';
          }}
        />
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <div className={`text-sm font-bold py-2 px-3 rounded text-center mb-2 transition-colors ${
          bidUpdated
            ? 'bg-green-200 text-green-700 border border-green-300'
            : 'bg-gray-100 text-green-600 border border-gray-200'
        }`}>
          {auction.bidder_count > 0 ? `Rp ${Math.floor(auction.current_price).toLocaleString('id-ID')}` : 'Rp -'}
        </div>

        <h2 className="text-sm font-semibold text-text mb-2 whitespace-nowrap overflow-hidden text-ellipsis">
          {auction.product_name}
        </h2>

        <div className="space-y-1 text-[12px] mb-2">
          <div className="flex justify-between">
            <span className="text-text-light">Quantity:</span>
            <span className="font-semibold">{auction.quantity}</span>
          </div>

          <div className="flex justify-between">
            <span className="text-text-light">Bidders:</span>
            <span className="font-semibold">{auction.bidder_count}</span>
          </div>
        </div>

        <div className={`text-xs font-medium py-2 px-3 rounded text-center mt-auto ${
          auction.status === 'ended' || auction.status === 'cancelled'
            ? 'bg-red-50 text-red-700 border border-red-200'
            : auction.status === 'scheduled'
            ? 'bg-yellow-50 text-yellow-700 border border-yellow-200'
            : 'bg-green-50 text-green-700 border border-green-200'
        }`}>
          {timeDisplay}
        </div>

        {showStore && auction.store_name && (
          <a
            href={`/stores/${auction.store_id}`}
            onClick={(e) => e.stopPropagation()}
            className="bg-warning text-black text-xs font-semibold py-1 px-2.5 rounded mt-2 whitespace-nowrap overflow-hidden text-ellipsis transition-colors hover:bg-[#ffb300] block no-underline"
          >
            {auction.store_name}
          </a>
        )}
      </div>
    </>
  );

  const handleCardClick = () => {
    navigate(`/auctions/${auction.auction_id}`);
  };

  if (onCancel) {
    const canCancel = (auction.status === 'scheduled' || auction.status === 'active') && auction.bidder_count === 0;

    return (
      <div className="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow overflow-hidden flex flex-col">
        <div 
          onClick={handleCardClick} 
          className="flex-1 flex flex-col cursor-pointer"
        >
          {cardContent}
        </div>
        <div className="px-4 pb-4 flex gap-2">
          <Link
            to={`/auctions/${auction.auction_id}`}
            className="flex-1 py-2 rounded text-sm font-medium bg-primary text-white hover:bg-primary/90 text-center no-underline"
          >
            View
          </Link>
          <button
            onClick={(e) => {
              e.preventDefault();
              if (canCancel) {
                onCancel();
              }
            }}
            disabled={!canCancel}
            className={`flex-1 py-2 rounded text-sm font-medium ${
              canCancel
                ? 'bg-red-500 text-white hover:bg-red-600'
                : 'bg-gray-100 text-gray-400 cursor-not-allowed'
            }`}
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={handleCardClick}
      className="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow overflow-hidden flex flex-col cursor-pointer"
    >
      {cardContent}
    </div>
  );
}