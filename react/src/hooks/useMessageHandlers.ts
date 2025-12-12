import { useCallback, useRef } from 'react';
import api from '@/services/api';
import type { Product } from '@/types/chat';

interface UseMessageHandlersProps {
  storeId: number | null;
  buyerId: number | null;
  userId: number | undefined;
  userRole: string | undefined;
  sendMessage: (storeId: number, buyerId: number, content: string, messageType?: 'text' | 'image' | 'item_preview', productId?: number) => void;
  startTyping: (storeId: number, buyerId: number) => void;
  stopTyping: (storeId: number, buyerId: number) => void;
}

export const useMessageHandlers = ({
  storeId,
  buyerId,
  userId,
  userRole,
  sendMessage,
  startTyping,
  stopTyping,
}: UseMessageHandlersProps) => {
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const getActualBuyerId = useCallback(() => {
    if (!userId) return null;
    return userRole === 'BUYER' ? userId : buyerId;
  }, [userId, userRole, buyerId]);

  const handleSendMessage = useCallback((messageInput: string, setMessageInput: (value: string) => void) => {
    if (!messageInput.trim() || !storeId || !userId) return;

    const actualBuyerId = getActualBuyerId();
    if (!actualBuyerId) return;

    sendMessage(storeId, actualBuyerId, messageInput);
    setMessageInput('');

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    stopTyping(storeId, actualBuyerId);
  }, [storeId, userId, getActualBuyerId, sendMessage, stopTyping]);

  const handleTyping = useCallback(() => {
    if (!storeId || !userId) return;

    const actualBuyerId = getActualBuyerId();
    if (!actualBuyerId) return;

    startTyping(storeId, actualBuyerId);

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      stopTyping(storeId, actualBuyerId);
    }, 3000);
  }, [storeId, userId, getActualBuyerId, startTyping, stopTyping]);

  const handleImageUpload = useCallback(async (
    e: React.ChangeEvent<HTMLInputElement>,
    onError: (message: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file || !storeId || !userId) return;

    const actualBuyerId = getActualBuyerId();
    if (!actualBuyerId) return;

    if (!file.type.startsWith('image/')) {
      onError('Please select an image file');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      onError('Image size must be less than 2MB');
      return;
    }

    const formData = new FormData();
    formData.append('image', file);

    try {
      const response = await api.post<{ success: boolean; data: { url: string } }>('/api/upload/chat', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      sendMessage(storeId, actualBuyerId, response.data.data.url, 'image');
    } catch {
      onError('Failed to upload image');
    }
  }, [storeId, userId, getActualBuyerId, sendMessage]);

  const handleSendProduct = useCallback((productId: number, productName: string) => {
    if (!storeId || !userId) return;

    const actualBuyerId = getActualBuyerId();
    if (!actualBuyerId) return;

    sendMessage(storeId, actualBuyerId, productName, 'item_preview', productId);
  }, [storeId, userId, getActualBuyerId, sendMessage]);

  const fetchProducts = useCallback(async () => {
    if (!userId || userRole !== 'SELLER') return [];

    const response = await api.get<{ success: boolean; products: Product[] }>('/api/seller/products?ajax=1');
    return response.data.products;
  }, [userId, userRole]);

  return {
    typingTimeoutRef,
    fileInputRef,
    handleSendMessage,
    handleTyping,
    handleImageUpload,
    handleSendProduct,
    fetchProducts,
  };
};
