import type { ReactNode } from 'react';

interface Column<T> {
  key: string;
  label: string;
  render: (item: T, index: number) => ReactNode;
  hideOnMobile?: boolean;
  width?: string;
}

interface TableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyExtractor: (item: T) => string | number;
  loading?: boolean;
  emptyMessage?: string;
  maxHeight?: string;
  rowClassName?: (item: T, index: number) => string;
}

export default function Table<T>({
  columns,
  data,
  keyExtractor,
  loading = false,
  emptyMessage = 'No data found',
  maxHeight,
  rowClassName,
}: TableProps<T>) {
  if (loading) {
    return (
      <div className={`overflow-x-auto bg-white rounded-lg ${maxHeight || ''}`}>
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200 sticky top-0">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={`px-3 min-[769px]:px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase ${column.hideOnMobile ? 'max-[768px]:hidden' : ''}`}
                  style={column.width ? { width: column.width } : undefined}
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {[...Array(5)].map((_, index) => (
              <tr key={`skeleton-${index}`} className="animate-pulse">
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={`px-3 min-[769px]:px-4 py-4 ${column.hideOnMobile ? 'max-[768px]:hidden' : ''}`}
                  >
                    <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="text-center py-8 bg-white rounded-lg">
        <p className="text-gray-600">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className={`overflow-x-auto bg-white rounded-lg ${maxHeight ? `overflow-y-auto ${maxHeight}` : ''}`}>
      <table className="w-full">
        <thead className="bg-gray-50 border-b border-gray-200 sticky top-0">
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                className={`px-3 min-[769px]:px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase ${column.hideOnMobile ? 'max-[768px]:hidden' : ''}`}
                style={column.width ? { width: column.width } : undefined}
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {data.map((item, index) => {
            const customClassName = rowClassName ? rowClassName(item, index) : '';
            return (
              <tr
                key={keyExtractor(item)}
                className={`hover:bg-gray-50 transition-colors ${customClassName}`}
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={`px-3 min-[769px]:px-4 py-4 text-sm ${column.hideOnMobile ? 'max-[768px]:hidden' : ''}`}
                  >
                    {column.render(item, index)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
