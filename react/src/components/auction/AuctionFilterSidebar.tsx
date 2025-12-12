import { useState, useEffect } from 'react';
import Dropdown from '@/components/ui/Dropdown';

interface AuctionFilterSidebarProps {
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  sortBy?: string;
  onSortByChange?: (value: string) => void;
  sortOptions?: { value: string; label: string }[];
  statusFilter?: string;
  onStatusChange?: (value: string) => void;
  statusOptions?: { value: string; label: string }[];
  categoryFilter?: string;
  onCategoryChange?: (value: string) => void;
  categoryOptions?: { value: string; label: string }[];
  sortOrder?: 'asc' | 'desc';
  onSortOrderToggle?: () => void;
}

export default function AuctionFilterSidebar({
  search,
  onSearchChange,
  searchPlaceholder = 'Search products...',
  sortBy,
  onSortByChange,
  sortOptions,
  statusFilter,
  onStatusChange,
  statusOptions,
  categoryFilter,
  onCategoryChange,
  categoryOptions,
  sortOrder,
  onSortOrderToggle,
}: AuctionFilterSidebarProps) {
  const [localSearch, setLocalSearch] = useState(search || '');

  useEffect(() => {
    setLocalSearch(search || '');
  }, [search]);

  useEffect(() => {
    if (!onSearchChange) return;
    const timer = setTimeout(() => {
      onSearchChange(localSearch);
    }, 300);
    return () => clearTimeout(timer);
  }, [localSearch, onSearchChange]);

  return (
    <div className="max-[768px]:static min-[769px]:sticky min-[769px]:top-[100px] min-[769px]:self-start h-fit">
      <div className="bg-white rounded-lg shadow-sm p-6">
        {onSearchChange && (
          <input
            type="text"
            placeholder={searchPlaceholder}
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary mb-4"
          />
        )}

        {(statusOptions || categoryOptions) && (
          <h3 className="font-semibold text-sm mb-3">Filters:</h3>
        )}

        {statusOptions && onStatusChange && (
          <div className="mb-4">
            <Dropdown
              options={statusOptions}
              value={statusFilter || 'all'}
              onChange={(e) => onStatusChange(e.target.value)}
              className="text-sm"
            />
          </div>
        )}

        {categoryOptions && onCategoryChange && (
          <div className="mb-4">
            <Dropdown
              options={categoryOptions}
              value={categoryFilter || 'all'}
              onChange={(e) => onCategoryChange(e.target.value)}
              className="text-sm"
            />
          </div>
        )}

        {sortOptions && onSortByChange && (
          <>
            <h3 className="font-semibold text-sm mb-3">Sort by:</h3>
            <div className="flex gap-2">
              <div className="flex-1">
                <Dropdown
                  options={sortOptions}
                  value={sortBy || sortOptions[0].value}
                  onChange={(e) => onSortByChange(e.target.value)}
                  className="text-sm"
                />
              </div>
              {onSortOrderToggle && (
                <button
                  type="button"
                  onClick={onSortOrderToggle}
                  className="px-3 py-2 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
                  title="Toggle sort order"
                  aria-label="Toggle sort order"
                >
                  <span className="text-lg" aria-hidden="true">
                    {sortOrder === 'asc' ? '↑' : '↓'}
                  </span>
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
