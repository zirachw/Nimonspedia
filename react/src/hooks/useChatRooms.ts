import { useState, useCallback, useRef, useEffect } from 'react';
import api from '@/services/api';
import type { ChatRoom, Store } from '@/types/chat';

export const useChatRooms = (userId: number | undefined, userRole: string | undefined) => {
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [stores, setStores] = useState<Store[]>([]);
  const [loadingStores, setLoadingStores] = useState(false);
  const userIdRef = useRef(userId);
  const userRoleRef = useRef(userRole);

  useEffect(() => {
    userIdRef.current = userId;
    userRoleRef.current = userRole;
  }, [userId, userRole]);

  const fetchRooms = useCallback(async (search = '', showLoading = true) => {
    if (!userIdRef.current || userRoleRef.current === 'ADMIN') {
      setLoadingRooms(false);
      return;
    }

    try {
      if (showLoading) {
        setLoadingRooms(true);
      }
      const response = await api.get<{ success: boolean; data: ChatRoom[] }>(
        `/api/chat/rooms?search=${encodeURIComponent(search)}`
      );
      setRooms(response.data.data);
    } catch (error) {
      setLoadingRooms(false);
      throw new Error('Failed to load chat rooms');
    } finally {
      if (showLoading) {
        setLoadingRooms(false);
      }
    }
  }, []);

  const fetchStores = useCallback(async () => {
    try {
      setLoadingStores(true);
      const response = await api.get<{ success: boolean; data: Store[] }>('/api/chat/stores');
      setStores(response.data.data);
    } catch (error) {
      throw new Error('Failed to load stores');
    } finally {
      setLoadingStores(false);
    }
  }, []);

  const createRoom = useCallback(async (storeId: number) => {
    const response = await api.post<{ success: boolean; data: ChatRoom }>('/api/chat/rooms', {
      store_id: storeId,
    });
    return response.data.data;
  }, []);

  return {
    rooms,
    loadingRooms,
    stores,
    loadingStores,
    fetchRooms,
    fetchStores,
    createRoom,
  };
};
