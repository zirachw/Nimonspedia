import { useMemo } from 'react';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  maxButtons?: number;
}

export default function Pagination({ currentPage, totalPages, onPageChange, maxButtons = 5 }: PaginationProps) {
  const pageNumbers = useMemo(() => {
    const startPage = Math.max(1, currentPage - Math.floor(maxButtons / 2));
    const endPage = Math.min(totalPages, startPage + maxButtons - 1);
    const adjustedStartPage = Math.max(1, endPage - maxButtons + 1);

    const pages: (number | 'ellipsis-start' | 'ellipsis-end')[] = [];

    if (adjustedStartPage > 1) {
      pages.push(1);
      if (adjustedStartPage > 2) {
        pages.push('ellipsis-start');
      }
    }

    for (let i = adjustedStartPage; i <= endPage; i++) {
      pages.push(i);
    }

    if (endPage < totalPages) {
      if (endPage < totalPages - 1) {
        pages.push('ellipsis-end');
      }
      pages.push(totalPages);
    }

    return pages;
  }, [currentPage, totalPages, maxButtons]);

  return (
    <div className="flex justify-center items-center gap-2 mt-16 max-[768px]:flex-wrap max-[768px]:gap-1.5">
      <button
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage <= 1}
        className={`px-4 py-2.5 max-[768px]:px-3 max-[768px]:py-2 border-2 border-border bg-white rounded-lg text-sm font-medium text-gray-900 transition-all duration-300 max-[768px]:text-xs ${
          currentPage <= 1
            ? 'opacity-50 cursor-not-allowed pointer-events-none'
            : 'hover:bg-background hover:border-primary cursor-pointer'
        }`}
        aria-label="Previous page"
      >
        Previous
      </button>

      {pageNumbers.map((page) => {
        if (page === 'ellipsis-start' || page === 'ellipsis-end') {
          return (
            <span key={`ellipsis-${page}`} className="px-2 py-2.5 text-gray-400">
              ...
            </span>
          );
        }

        return (
          <button
            key={`page-${page}`}
            onClick={() => onPageChange(page)}
            className={`px-4 py-2.5 max-[768px]:px-3 max-[768px]:py-2 border-2 rounded-lg text-sm font-medium transition-all duration-300 max-[768px]:text-xs ${
              page === currentPage
                ? 'bg-primary text-white border-primary'
                : 'bg-white text-gray-900 border-border hover:bg-background hover:border-primary'
            }`}
            aria-current={page === currentPage ? 'page' : undefined}
            aria-label={`Page ${page}`}
          >
            {page}
          </button>
        );
      })}

      <button
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage >= totalPages}
        className={`px-4 py-2.5 max-[768px]:px-3 max-[768px]:py-2 border-2 border-border bg-white rounded-lg text-sm font-medium text-gray-900 transition-all duration-300 max-[768px]:text-xs ${
          currentPage >= totalPages
            ? 'opacity-50 cursor-not-allowed pointer-events-none'
            : 'hover:bg-background hover:border-primary cursor-pointer'
        }`}
        aria-label="Next page"
      >
        Next
      </button>
    </div>
  );
}
