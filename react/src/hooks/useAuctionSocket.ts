import { useEffect, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import type { Socket } from 'socket.io-client';
import type { Auction, Bid } from '@/types/auction';

interface AuctionUpdateData {
  auction: Auction;
  bids: Bid[];
  latestBid: Bid & { bidder_name: string };
}

interface AuctionEndData {
  auction: Auction;
  bids: Bid[];
}

interface AuctionActivatedData {
  auctionId: number;
}

interface AuctionErrorData {
  message: string;
  reason?: string;
}

export function useAuctionSocket(auctionId: number | null) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [auctionUpdate, setAuctionUpdate] = useState<AuctionUpdateData | null>(null);
  const [auctionEnd, setAuctionEnd] = useState<AuctionEndData | null>(null);
  const [auctionActivated, setAuctionActivated] = useState<AuctionActivatedData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!auctionId) return;

    const socketInstance = io('http://localhost/auction', {
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });

    const handleConnect = () => {
      console.log('[WebSocket] Connected to auction namespace');
      setIsConnected(true);
    };

    const handleDisconnect = () => {
      console.log('[WebSocket] Disconnected from auction namespace');
      setIsConnected(false);
    };

    const handleConnectError = (err: Error) => {
      console.error('[WebSocket] Connection error:', err.message);
      setError(err.message);
      setIsConnected(false);
    };

    const handleAuctionUpdate = (data: AuctionUpdateData) => {
      console.log('[WebSocket] Auction update received:', data);
      setAuctionUpdate(data);
    };

    const handleAuctionEnd = (data: AuctionEndData) => {
      console.log('[WebSocket] Auction ended:', data);
      setAuctionEnd(data);
    };

    const handleAuctionActivated = (data: AuctionActivatedData) => {
      console.log('[WebSocket] Auction activated:', data);
      setAuctionActivated(data);
    };

    const handleAuctionError = (data: AuctionErrorData) => {
      console.error('[WebSocket] Auction error:', data);
      setError(data.reason || data.message);
    };

    socketInstance.on('connect', handleConnect);
    socketInstance.on('disconnect', handleDisconnect);
    socketInstance.on('connect_error', handleConnectError);
    socketInstance.on(`auction:${auctionId}:update`, handleAuctionUpdate);
    socketInstance.on(`auction:${auctionId}:ended`, handleAuctionEnd);
    socketInstance.on(`auction:${auctionId}:activated`, handleAuctionActivated);
    socketInstance.on('auction:error', handleAuctionError);

    setSocket(socketInstance);

    return () => {
      socketInstance.off('connect', handleConnect);
      socketInstance.off('disconnect', handleDisconnect);
      socketInstance.off('connect_error', handleConnectError);
      socketInstance.off(`auction:${auctionId}:update`, handleAuctionUpdate);
      socketInstance.off(`auction:${auctionId}:ended`, handleAuctionEnd);
      socketInstance.off(`auction:${auctionId}:activated`, handleAuctionActivated);
      socketInstance.off('auction:error', handleAuctionError);
      socketInstance.disconnect();
    };
  }, [auctionId]);

  const placeBid = useCallback((amount: number) => {
    if (!socket || !isConnected || !auctionId) {
      setError('Not connected to server');
      return;
    }

    socket.emit('auction:bid', { auctionId, bidAmount: amount });
  }, [socket, isConnected, auctionId]);

  return {
    socket,
    isConnected,
    auctionUpdate,
    auctionEnd,
    auctionActivated,
    error,
    placeBid,
  };
}
