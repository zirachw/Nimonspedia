import { useState, useEffect } from 'react';

interface CountdownTimerProps {
  endTime: string;
  startTime?: string;
  status?: 'scheduled' | 'active' | 'ended' | 'cancelled';
  bidderCount?: number;
}

export default function CountdownTimer({ endTime, startTime, status, bidderCount = 0 }: CountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState('');

  useEffect(() => {
    const calculateTimeLeft = () => {
      // For scheduled auctions, count down to start time
      if (status === 'scheduled' && startTime) {
        const start = new Date(startTime).getTime();
        const now = new Date().getTime();
        const difference = start - now;

        if (difference <= 0) {
          setTimeLeft('Starting');
          return;
        }

        const days = Math.floor(difference / (1000 * 60 * 60 * 24));
        const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((difference % (1000 * 60)) / 1000);

        if (days > 0) {
          setTimeLeft(`${days}:${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`);
        } else {
          setTimeLeft(`${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`);
        }
        return;
      }

      // For active auctions with no bids
      if (status === 'active' && bidderCount === 0) {
        setTimeLeft('Waiting for first bid...');
        return;
      }

      // For active auctions with bids, count down to end time
      if (!endTime || endTime === 'null') {
        setTimeLeft('Waiting for first bid...');
        return;
      }

      const end = new Date(endTime).getTime();
      const now = new Date().getTime();
      const difference = end - now;

      if (difference <= 0) {
        setTimeLeft('Ended');
        return;
      }

      const days = Math.floor(difference / (1000 * 60 * 60 * 24));
      const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((difference % (1000 * 60)) / 1000);

      if (days > 0) {
        setTimeLeft(`${days}:${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`);
      } else {
        setTimeLeft(`${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`);
      }
    };

    calculateTimeLeft();
    const interval = setInterval(calculateTimeLeft, 1000);

    return () => clearInterval(interval);
  }, [endTime, startTime, status, bidderCount]);

  return (
    <span className={timeLeft === 'Ended' ? 'text-red-600 font-semibold' : 'text-gray-700'}>
      {timeLeft}
    </span>
  );
}
