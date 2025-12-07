import { io, Socket } from 'socket.io-client';

export interface AuctionUpdateData {
  auctionId: number;
  currentPrice: number;
  highestBidderId: number;
  highestBidderName: string;
  bidCount: number;
  timestamp: string;
}

export interface AuctionEndedData {
  auctionId: number;
  status: string;
  finalPrice: number;
  winnerId: number | null;
  winnerName: string | null;
  timestamp: string;
}

export interface AuctionCountdownData {
  auctionId: number;
  secondsRemaining: number;
  timestamp: string;
}

export interface AuctionErrorData {
  auctionId?: number;
  error: string;
}

class AuctionWebSocket {
  private socket: Socket | null = null;
  private isConnecting = false;

  connect(): Promise<Socket> {
    return new Promise((resolve, reject) => {
      if (this.socket?.connected) {
        resolve(this.socket);
        return;
      }

      if (this.isConnecting) {
        // Wait for connection
        const checkInterval = setInterval(() => {
          if (this.socket?.connected) {
            clearInterval(checkInterval);
            resolve(this.socket);
          }
        }, 100);
        setTimeout(() => {
          clearInterval(checkInterval);
          reject(new Error('Connection timeout'));
        }, 10000);
        return;
      }

      this.isConnecting = true;

      this.socket = io('/auction', {
        withCredentials: true,
        transports: ['websocket', 'polling'],
      });

      this.socket.on('connect', () => {
        console.log('✅ Connected to auction WebSocket');
        this.isConnecting = false;
        resolve(this.socket!);
      });

      this.socket.on('connect_error', (error) => {
        console.error('❌ WebSocket connection error:', error);
        this.isConnecting = false;
        reject(error);
      });

      this.socket.on('disconnect', (reason) => {
        console.log('Disconnected from auction WebSocket:', reason);
        this.isConnecting = false;
      });
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  joinAuction(auctionId: number) {
    if (!this.socket?.connected) {
      console.error('WebSocket not connected');
      return;
    }
    this.socket.emit('auction:join', auctionId);
  }

  leaveAuction(auctionId: number) {
    if (!this.socket?.connected) {
      console.error('WebSocket not connected');
      return;
    }
    this.socket.emit('auction:leave', auctionId);
  }

  placeBid(auctionId: number, amount: number) {
    if (!this.socket?.connected) {
      throw new Error('WebSocket not connected');
    }
    this.socket.emit('auction:bid', { auctionId, amount });
  }

  onAuctionUpdate(callback: (data: AuctionUpdateData) => void) {
    this.socket?.on('auction:update', callback);
  }

  onBidSuccess(callback: (data: { auctionId: number; amount: number; timestamp: string }) => void) {
    this.socket?.on('auction:bid_success', callback);
  }

  onCountdown(callback: (data: AuctionCountdownData) => void) {
    this.socket?.on('auction:countdown', callback);
  }

  onEndingSoon(callback: (data: AuctionCountdownData) => void) {
    this.socket?.on('auction:ending_soon', callback);
  }

  onAuctionEnded(callback: (data: AuctionEndedData) => void) {
    this.socket?.on('auction:ended', callback);
  }

  onError(callback: (data: AuctionErrorData) => void) {
    this.socket?.on('auction:error', callback);
  }

  offAuctionUpdate(callback: (data: AuctionUpdateData) => void) {
    this.socket?.off('auction:update', callback);
  }

  offBidSuccess(callback: (data: { auctionId: number; amount: number; timestamp: string }) => void) {
    this.socket?.off('auction:bid_success', callback);
  }

  offCountdown(callback: (data: AuctionCountdownData) => void) {
    this.socket?.off('auction:countdown', callback);
  }

  offEndingSoon(callback: (data: AuctionCountdownData) => void) {
    this.socket?.off('auction:ending_soon', callback);
  }

  offAuctionEnded(callback: (data: AuctionEndedData) => void) {
    this.socket?.off('auction:ended', callback);
  }

  offError(callback: (data: AuctionErrorData) => void) {
    this.socket?.off('auction:error', callback);
  }

  isConnected(): boolean {
    return this.socket?.connected || false;
  }
}

export const auctionSocket = new AuctionWebSocket();
