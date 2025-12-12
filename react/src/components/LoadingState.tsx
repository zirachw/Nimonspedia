interface LoadingStateProps {
  fullScreen?: boolean;
  message?: string;
}

export default function LoadingState({ fullScreen = true, message }: LoadingStateProps) {
  const containerClass = fullScreen
    ? 'min-h-screen bg-bg flex flex-col items-center justify-center'
    : 'flex flex-col items-center justify-center py-8';

  return (
    <div className={containerClass}>
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      {message && <p className="text-gray-600 mt-4">{message}</p>}
    </div>
  );
}
