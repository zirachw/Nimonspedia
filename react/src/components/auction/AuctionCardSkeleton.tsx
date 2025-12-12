export default function AuctionCardSkeleton() {
  return (
    <div className="bg-white rounded-lg shadow-sm overflow-hidden flex flex-col">
      <div className="relative w-full pb-[100%] bg-gray-200 animate-pulse"></div>

      <div className="p-4 flex-1 flex flex-col">
        <div className="h-10 bg-gray-200 rounded mb-2 animate-pulse"></div>

        <div className="h-4 bg-gray-200 rounded mb-2 animate-pulse w-3/4"></div>

        <div className="space-y-1 mb-2">
          <div className="h-3 bg-gray-200 rounded animate-pulse"></div>
          <div className="h-3 bg-gray-200 rounded animate-pulse"></div>
        </div>

        <div className="h-8 bg-gray-200 rounded mt-auto animate-pulse"></div>

        <div className="h-6 bg-gray-200 rounded mt-2 animate-pulse w-2/3"></div>
      </div>
    </div>
  );
}
