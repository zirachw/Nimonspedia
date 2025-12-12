import { useMemo, useState, useEffect } from 'react';
import Table from '@/components/ui/Table';
import Button from '@/components/ui/Button';
import type { Bid } from '@/types/auction';

interface BidHistoryProps {
  bids: Bid[];
  currentUserId?: number;
}

export default function BidHistory({ bids: allBids, currentUserId }: BidHistoryProps) {
  const [displayedBids, setDisplayedBids] = useState<Bid[]>([]);
  const [loading, setLoading] = useState(false);
  const INITIAL_LIMIT = 10;

  useEffect(() => {
    setDisplayedBids(allBids.slice(0, INITIAL_LIMIT));
  }, [allBids]);

  const handleLoadMore = () => {
    setLoading(true);
    setTimeout(() => {
      const currentCount = displayedBids.length;
      const nextBatch = allBids.slice(0, currentCount + 10);
      setDisplayedBids(nextBatch);
      setLoading(false);
    }, 300);
  };

  const hasMore = displayedBids.length < allBids.length;
  const formatDate = useMemo(() => {
    return (dateString: string) => {
      const date = new Date(dateString);
      return date.toLocaleString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    };
  }, []);

  const columns = useMemo(() => [
    {
      key: 'rank',
      label: 'Rank',
      width: '60px',
      render: (_: Bid, index: number) => {
        const isHighest = index === 0;
        return (
          <span className={`font-bold ${isHighest ? 'text-green-600' : 'text-gray-500'}`}>
            {isHighest ? '🏆' : `#${index + 1}`}
          </span>
        );
      },
    },
    {
      key: 'bidder',
      label: 'Bidder',
      width: '40%',
      render: (bid: Bid) => {
        const isCurrentUser = currentUserId !== undefined && currentUserId === bid.bidder_id;

        return (
          <div>
            <span className="font-semibold text-gray-900 text-sm">
              {bid.bidder_name}
            </span>
            {isCurrentUser && (
              <span className="ml-2 px-2 py-0.5 text-xs bg-blue-100 text-blue-700 rounded-full">
                You
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: 'amount',
      label: 'Bid',
      width: '30%',
      render: (bid: Bid) => {
        return (
          <span className="font-semibold text-xs text-gray-900">
            Rp {bid.bid_amount.toLocaleString('id-ID')}
          </span>
        );
      },
    },
    {
      key: 'time',
      label: 'Time',
      hideOnMobile: true,
      width: '25%',
      render: (bid: Bid) => (
        <span className="text-xs text-gray-600">{formatDate(bid.bid_time)}</span>
      ),
    },
  ], [currentUserId, formatDate]);

  return (
    <div className="bg-white rounded-lg shadow p-6 max-[768px]:p-4">
      <h3 className="text-base font-semibold mb-4 max-[768px]:text-sm">
        Bid History ({allBids.length})
      </h3>

      <Table
        columns={columns}
        data={displayedBids}
        keyExtractor={(bid: Bid) => bid.bid_id}
        loading={false}
        emptyMessage="No bids yet"
        maxHeight="max-h-[500px]"
        rowClassName={(bid: Bid, index: number) => {
          const isCurrentUser = currentUserId === bid.bidder_id;
          const isHighest = index === 0;

          if (isHighest) return 'bg-green-50 hover:bg-green-100';
          if (isCurrentUser) return 'bg-blue-50 hover:bg-blue-100';
          return '';
        }}
      />

      {hasMore && (
        <div className="mt-4 text-center">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleLoadMore}
            disabled={loading}
          >
            {loading ? 'Loading...' : `Load More (${allBids.length - displayedBids.length} remaining)`}
          </Button>
        </div>
      )}
    </div>
  );
}
