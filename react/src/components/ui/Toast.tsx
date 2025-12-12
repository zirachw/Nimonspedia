import { useEffect } from 'react';

interface ToastProps {
  message: string;
  type?: 'success' | 'error' | 'warning' | 'info';
  onClose: () => void;
  duration?: number;
}

export default function Toast({ message, type = 'info', onClose, duration = 4000 }: ToastProps) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, duration);

    return () => clearTimeout(timer);
  }, [onClose, duration]);

  const titles: Record<string, string> = {
    success: 'Success!',
    error: 'Error!',
    info: 'Info!',
    warning: 'Warning!',
  };

  const borderColors: Record<string, string> = {
    success: 'border-l-success',
    error: 'border-l-danger',
    warning: 'border-l-warning',
    info: 'border-l-primary',
  };

  const titleColors: Record<string, string> = {
    success: 'text-success',
    error: 'text-danger',
    warning: 'text-[#d39e00]',
    info: 'text-primary',
  };

  return (
    <div
      className={`fixed top-20 right-5 min-w-[300px] max-w-[400px] bg-white rounded-lg shadow-[0_4px_12px_rgba(0,0,0,0.15),0_0_0_1px_rgba(0,0,0,0.05)] p-4 z-10000 animate-[slideIn_0.3s_cubic-bezier(0.68,-0.55,0.265,1.55)] border-l-4 ${borderColors[type]}
      sm:top-[60px] sm:right-2.5 sm:left2.5right-2.5 sm:min-w-0 sm:max-w-none`}
    >
      <div className="flex flex-col gap-1">
        <div className={`text-sm font-bold ${titleColors[type]}`}>
          {titles[type]}
        </div>
        <div className="text-[13px] text-text-light leading-relaxed">
          {message}
        </div>
      </div>
    </div>
  );
}
