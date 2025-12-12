import { useState, useEffect, useCallback, useRef, useMemo, useLayoutEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import Layout from '@/components/Layout';
import Toast from '@/components/ui/Toast';
import MessageBubble from '@/components/chat/MessageBubble';
import { useChatSocket } from '@/hooks/useChatSocket';
import { useChatRooms } from '@/hooks/useChatRooms';
import { useMessageHandlers } from '@/hooks/useMessageHandlers';
import { useDebounce } from '@/hooks/useDebounce';
import type { Product } from '@/types/chat';

export default function ChatPage() {
  const { user, loading: authLoading, featureFlags, refreshFeatureFlags } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchQuery, setSearchQuery] = useState('');
  const [messageInput, setMessageInput] = useState('');
  const [toastMessage, setToastMessage] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [showMessageOptions, setShowMessageOptions] = useState(false);
  const [showProductList, setShowProductList] = useState(false);
  
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  
  const [isRoomReady, setIsRoomReady] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [hasMoreMessages, setHasMoreMessages] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const searchQueryRef = useRef(searchQuery);
  const optionsRef = useRef<HTMLDivElement>(null);
  
  const previousMessageCountRef = useRef(0);
  const lastMessageIdRef = useRef<number | null>(null);
  const previousScrollHeightRef = useRef(0);
  const loadingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const storeId = useMemo(() => 
    searchParams.get('store') ? parseInt(searchParams.get('store')!, 10) : null, 
    [searchParams]
  );

  const buyerId = useMemo(() => 
    searchParams.get('buyer') ? parseInt(searchParams.get('buyer')!, 10) : null, 
    [searchParams]
  );

  const {
    isConnected,
    joinRoom,
    leaveRoom,
    sendMessage,
    startTyping,
    stopTyping,
    loadMore,
    messages,
    typingUsers,
    error: socketError,
    onRoomUpdate,
    onHasMoreMessages,
  } = useChatSocket();

  const {
    rooms,
    loadingRooms,
    stores,
    loadingStores,
    fetchRooms,
    fetchStores,
  } = useChatRooms(user?.id, user?.role);

  const {
    handleSendMessage: sendTextMessage,
    handleTyping,
    handleImageUpload,
    handleSendProduct,
    fetchProducts: getProducts,
  } = useMessageHandlers({
    storeId,
    buyerId,
    userId: user?.id,
    userRole: user?.role,
    sendMessage,
    startTyping,
    stopTyping,
  });

  const debouncedSearchQuery = useDebounce(searchQuery, 300);

  const activeRoom = useMemo(() => 
    rooms.find(r => r.store_id === storeId && r.buyer_id === (buyerId || user?.id)), 
    [rooms, storeId, buyerId, user?.id]
  );

  const selectedStore = useMemo(() => {
    if (storeId && !activeRoom) {
      return stores.find(s => s.id === storeId);
    }
    return null;
  }, [storeId, activeRoom, stores]);

  useEffect(() => {
    searchQueryRef.current = searchQuery;
  }, [searchQuery]);

  useEffect(() => {
    fetchRooms(debouncedSearchQuery);
  }, [debouncedSearchQuery, fetchRooms]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) refreshFeatureFlags();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [refreshFeatureFlags]);

  useEffect(() => {
    if (!authLoading && !user) {
      window.location.href = '/login';
    }
  }, [authLoading, user]);

  useEffect(() => {
    if (socketError) {
      setToastMessage({ message: socketError, type: 'error' });
    }
  }, [socketError]);

  useEffect(() => {
    onRoomUpdate(() => {
      fetchRooms(searchQueryRef.current, false);
    });
  }, [onRoomUpdate, fetchRooms]);

  useEffect(() => {
    onHasMoreMessages(setHasMoreMessages);
  }, [onHasMoreMessages]);

  useEffect(() => {
    return () => {
      if (loadingTimeoutRef.current) clearTimeout(loadingTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (optionsRef.current && !optionsRef.current.contains(event.target as Node)) {
        setShowMessageOptions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  useEffect(() => {
    if (storeId && user) {
      const actualBuyerId = user.role === 'BUYER' ? user.id : buyerId;
      if (actualBuyerId) {
        setIsRoomReady(false);
        previousMessageCountRef.current = 0;
        lastMessageIdRef.current = null;
        previousScrollHeightRef.current = 0;
        
        joinRoom(storeId, actualBuyerId);
        return () => leaveRoom(storeId, actualBuyerId);
      }
    }
  }, [storeId, buyerId, user, joinRoom, leaveRoom]);

  const scrollToBottom = useCallback((smooth = true) => {
    if (!messagesContainerRef.current) return;
    if (smooth) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    } else {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
    }
  }, []);

  useLayoutEffect(() => {
    if (!messagesContainerRef.current) return;
    
    const container = messagesContainerRef.current;
    const currentCount = messages.length;
    const prevCount = previousMessageCountRef.current;
    const lastMessage = messages[messages.length - 1];
    const currentLastId = lastMessage ? lastMessage.message_id : null;
    const prevLastId = lastMessageIdRef.current;

    if (currentCount > 0) {
      if (!isRoomReady) {
        if (container.scrollHeight > container.clientHeight) {
          container.scrollTop = container.scrollHeight;
        }
        setIsRoomReady(true);
      } else if (currentCount > prevCount) {
        if (currentLastId !== prevLastId) {
           scrollToBottom(true);
        } else {
           const newScrollHeight = container.scrollHeight;
           const diff = newScrollHeight - (previousScrollHeightRef.current || 0);
           container.scrollTop = diff;
        }
      }
    }

    previousMessageCountRef.current = currentCount;
    lastMessageIdRef.current = currentLastId;
    previousScrollHeightRef.current = container.scrollHeight;
  }, [messages, isRoomReady, scrollToBottom]);

  const handleScroll = useCallback(() => {
    if (!messagesContainerRef.current || !storeId || !user) return;

    const container = messagesContainerRef.current;
    const actualBuyerId = user.role === 'BUYER' ? user.id : buyerId;
    if (!actualBuyerId) return;

    const isScrollable = container.scrollHeight > container.clientHeight;

    if (isScrollable && container.scrollTop === 0 && hasMoreMessages && !loadingMessages) {
      setLoadingMessages(true);
      loadMore(storeId, actualBuyerId, messages.length);
      
      if (loadingTimeoutRef.current) clearTimeout(loadingTimeoutRef.current);
      loadingTimeoutRef.current = setTimeout(() => setLoadingMessages(false), 500);
    }
  }, [hasMoreMessages, loadingMessages, storeId, buyerId, user, loadMore, messages]);

  const handleNewChat = useCallback((selectedStoreId: number) => {
    if (!user) return;
    setShowNewChatModal(false);
    setSearchParams({ store: String(selectedStoreId), buyer: String(user.id) });
  }, [user, setSearchParams]);

  const handleProductsFetch = useCallback(async () => {
    try {
      setLoadingProducts(true);
      const productsList = await getProducts();
      setProducts(productsList || []);
    } catch {
      setToastMessage({ message: 'Failed to load products', type: 'error' });
    } finally {
      setLoadingProducts(false);
    }
  }, [getProducts]);

  const handleSendProductClick = useCallback((productId: number, productName: string) => {
    handleSendProduct(productId, productName);
    setShowProductList(false);
    setShowMessageOptions(false);
  }, [handleSendProduct]);

  const handleImageUploadWrapper = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    handleImageUpload(e, (message) => setToastMessage({ message, type: 'error' }));
    setShowMessageOptions(false);
  }, [handleImageUpload]);

  const formatTimestamp = useCallback((timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min ago`;
    if (diffHours < 24) return `${diffHours} hr ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;

    return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
  }, []);

  const formatMessageTime = useCallback((timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }, []);

  if (authLoading) {
    return (
      <Layout showFooter={false} fullScreen={true}>
        <div className="h-full flex flex-col md:flex-row overflow-hidden">
          <div className="w-full md:w-80 shrink-0 border-r border-gray-200 bg-white flex flex-col">
            <div className="shrink-0 p-4 border-b border-gray-200 bg-white">
              <div className="flex items-center gap-2 mb-3">
                <div className="h-7 bg-gray-200 rounded w-16 animate-pulse"></div>
                <div className="ml-auto h-7 bg-gray-200 rounded w-24 animate-pulse"></div>
              </div>
              <div className="h-10 bg-gray-200 rounded animate-pulse"></div>
            </div>

            <div className="flex-1 overflow-y-auto bg-white" style={{ minHeight: 0 }}>
              <div className="space-y-2 p-2">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="p-3 border-b border-gray-100">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-gray-200 animate-pulse shrink-0"></div>
                      <div className="flex-1 min-w-0">
                        <div className="h-4 bg-gray-200 rounded w-3/4 mb-2 animate-pulse"></div>
                        <div className="h-3 bg-gray-200 rounded w-1/2 animate-pulse"></div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex-1 bg-gray-50 flex items-center justify-center" style={{ minWidth: 0 }}>
            <div className="text-center px-4">
              <div className="text-6xl mb-4">💬</div>
              <h3 className="text-xl font-semibold text-gray-700 mb-2">Select a conversation</h3>
              <p className="text-gray-500">Choose a chat from the sidebar to start messaging</p>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  if (!user) return null;

  if (featureFlags && !featureFlags.chat_enabled) {
    return (
      <Layout>
        <div className="min-h-[60vh] flex items-center justify-center px-4">
          <div className="text-center max-w-md mx-auto">
            <div className="text-6xl mb-4 max-[768px]:text-5xl">🔒</div>
            <h2 className="text-2xl font-bold text-text mb-2 max-[768px]:text-xl">Chat Feature Disabled</h2>
            <p className="text-base text-text-light max-[768px]:text-sm">The chat feature is currently unavailable.</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout showFooter={false} fullScreen={true}>
      {toastMessage && (
        <Toast
          message={toastMessage.message}
          type={toastMessage.type}
          onClose={() => setToastMessage(null)}
        />
      )}

      <div className="h-full flex flex-col md:flex-row overflow-hidden">
        <div className={`w-full md:w-80 shrink-0 border-r border-gray-200 bg-white flex flex-col ${storeId ? 'hidden md:flex' : 'flex'}`}>
          <div className="shrink-0 p-4 border-b border-gray-200 bg-white">
            <div className="flex items-center gap-2 mb-3">
              <h2 className="text-lg font-bold text-text">Chat</h2>
              {user.role === 'BUYER' && (
                <button
                  onClick={() => {
                    fetchStores();
                    setShowNewChatModal(true);
                  }}
                  className="ml-auto text-xs bg-primary text-white px-3 py-1.5 rounded hover:bg-primary/90"
                >
                  + New Chat
                </button>
              )}
            </div>
            <input
              type="text"
              placeholder={user.role === 'BUYER' ? 'Search stores...' : 'Search buyers...'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div className="flex-1 overflow-y-auto bg-white" style={{ minHeight: 0 }}>
            {loadingRooms ? (
              <div className="space-y-2 p-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="p-3 border-b border-gray-100">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-gray-200 animate-pulse shrink-0"></div>
                      <div className="flex-1 min-w-0">
                        <div className="h-4 bg-gray-200 rounded w-3/4 mb-2 animate-pulse"></div>
                        <div className="h-3 bg-gray-200 rounded w-1/2 animate-pulse"></div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : rooms.length === 0 ? (
              <div className="text-center py-8 px-4">
                <p className="text-gray-500 text-sm mb-3">No conversations yet</p>
                {user.role === 'BUYER' && (
                  <button
                    onClick={() => {
                      fetchStores();
                      setShowNewChatModal(true);
                    }}
                    className="text-sm bg-primary text-white px-4 py-2 rounded hover:bg-primary/90"
                  >
                    Start Chat
                  </button>
                )}
              </div>
            ) : (
              rooms.map((room) => {
                const isActive = room.store_id === storeId && room.buyer_id === (buyerId || user.id);
                const displayName = user.role === 'BUYER' ? room.store_name : room.buyer_name;
                const displayLogo = user.role === 'BUYER' ? room.store_logo : null;

                return (
                  <button
                    key={`${room.store_id}-${room.buyer_id}`}
                    onClick={() => setSearchParams({ store: String(room.store_id), buyer: String(room.buyer_id) })}
                    className={`w-full p-3 border-b border-gray-100 hover:bg-gray-50 text-left transition-colors ${
                      isActive ? 'bg-primary/10' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <img
                        src={displayLogo || '/assets/logo-placeholder.png'}
                        alt=""
                        className="w-12 h-12 rounded-full object-cover shrink-0"
                        onError={(e) => { e.currentTarget.src = '/assets/logo-placeholder.png'; }}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-semibold text-sm text-text truncate">
                            {displayName}
                          </span>
                          {room.last_message_at && (
                            <span className="text-xs text-gray-500 ml-2 shrink-0">
                              {formatTimestamp(room.last_message_at)}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between">
                          <p className="text-xs text-gray-600 truncate flex items-center gap-1">
                            {room.last_message_type === 'image' ? (
                              <>
                                <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                                <span>Image</span>
                              </>
                            ) : room.last_message_type === 'item_preview' ? (
                              <>
                                <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                                </svg>
                                <span>Product</span>
                              </>
                            ) : room.last_message_preview ? (
                              room.last_message_preview.length > 50
                                ? `${room.last_message_preview.substring(0, 50)}...`
                                : room.last_message_preview
                            ) : (
                              'No messages yet'
                            )}
                          </p>
                          {room.unread_count !== undefined && room.unread_count > 0 && (
                            <span className="ml-2 bg-primary text-white text-xs rounded-full px-2 py-0.5 shrink-0">
                              {room.unread_count}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className={`flex-1 flex flex-col bg-gray-50 ${!storeId ? 'max-[1023px]:hidden' : ''}`} style={{ minHeight: 0 }}>
          {!storeId ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <div className="text-6xl mb-4">💬</div>
                <h3 className="text-xl font-semibold text-gray-700 mb-2">Welcome</h3>
                <p className="text-gray-500">Select a conversation to start chatting</p>
              </div>
            </div>
          ) : (
            <>
              <div className="shrink-0 bg-white p-4 border-b border-gray-200 flex items-center gap-3">
                <button
                  onClick={() => setSearchParams({})}
                  className="min-[1024px]:hidden text-primary hover:text-primary-dark"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                <img
                  src={
                    user.role === 'BUYER'
                      ? (activeRoom?.store_logo || selectedStore?.logo || '/assets/logo-placeholder.png')
                      : '/assets/logo-placeholder.png'
                  }
                  alt=""
                  className="w-10 h-10 rounded-full object-cover"
                  onError={(e) => { e.currentTarget.src = '/assets/logo-placeholder.png'; }}
                />
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-text truncate">
                    {activeRoom
                      ? (user.role === 'BUYER' ? activeRoom.store_name : activeRoom.buyer_name)
                      : selectedStore?.name || 'New Chat'
                    }
                  </h3>
                  <p className="text-xs text-gray-500">
                    {isConnected ? 'Online' : 'Offline'}
                  </p>
                </div>
              </div>

              <div
                ref={messagesContainerRef}
                onScroll={handleScroll}
                className="flex-1 overflow-y-auto p-4 space-y-4"
                style={{ minHeight: 0 }}
              >
                {loadingMessages && isRoomReady && (
                  <div className="text-center py-2">
                    <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                  </div>
                )}

                {messages.map((message) => (
                  <MessageBubble
                    key={message.message_id}
                    message={message}
                    isMine={message.sender_id === user.id}
                    formatMessageTime={formatMessageTime}
                  />
                ))}

                {Array.from(typingUsers.values()).map((userName) => (
                  <div key={userName} className="flex justify-start">
                    <div className="bg-white text-gray-600 px-4 py-2 rounded-lg text-sm border border-gray-200">
                      <span className="italic">{userName} is typing...</span>
                    </div>
                  </div>
                ))}

                <div ref={messagesEndRef} />
              </div>

              <div className="shrink-0 p-4 border-t border-gray-200 bg-white">
                <div className="flex gap-2 items-end relative">
                  <div className="relative" ref={optionsRef}>
                    <button
                      onClick={() => setShowMessageOptions(!showMessageOptions)}
                      className="w-10 h-10 flex items-center justify-center text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
                      disabled={!isConnected}
                    >
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                    </button>

                    {showMessageOptions && (
                      <div className="absolute bottom-full left-0 mb-2 bg-white border border-gray-200 rounded-lg shadow-lg py-2 min-w-40 z-10">
                        <button
                          onClick={() => {
                            fileInputRef.current?.click();
                            setShowMessageOptions(false);
                          }}
                          className="w-full px-4 py-2 text-left hover:bg-gray-50 flex items-center gap-3 text-sm"
                        >
                          <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          Image
                        </button>
                        {user?.role === 'SELLER' && (
                          <button
                            onClick={() => {
                              handleProductsFetch();
                              setShowProductList(true);
                              setShowMessageOptions(false);
                            }}
                            className="w-full px-4 py-2 text-left hover:bg-gray-50 flex items-center gap-3 text-sm"
                          >
                            <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                            </svg>
                            Choose Product
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleImageUploadWrapper}
                    accept="image/*"
                    className="hidden"
                  />

                  <input
                    type="text"
                    placeholder="Type a message..."
                    value={messageInput}
                    onChange={(e) => {
                      setMessageInput(e.target.value);
                      handleTyping();
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        sendTextMessage(messageInput, setMessageInput);
                      }
                    }}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-primary"
                    disabled={!isConnected}
                  />
                  <button
                    onClick={() => sendTextMessage(messageInput, setMessageInput)}
                    disabled={!messageInput.trim() || !isConnected}
                    className="bg-primary text-white px-6 py-2 rounded hover:bg-primary/90 disabled:bg-gray-400 disabled:cursor-not-allowed"
                  >
                    Send
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {showNewChatModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full max-h-[80vh] overflow-hidden flex flex-col">
            <div className="p-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-lg font-bold">Select Store</h3>
              <button
                onClick={() => setShowNewChatModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {loadingStores ? (
                <div className="space-y-2">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="p-3 border border-gray-200 rounded">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-gray-200 animate-pulse"></div>
                        <div className="h-4 bg-gray-200 rounded w-32 animate-pulse"></div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {stores.map((store) => (
                    <button
                      key={store.id}
                      onClick={() => handleNewChat(store.id)}
                      className="w-full p-3 border border-gray-200 rounded hover:bg-gray-50 text-left flex items-center gap-3"
                    >
                      <img
                        src={store.logo || '/assets/logo-placeholder.png'}
                        alt=""
                        className="w-12 h-12 rounded-full object-cover"
                        onError={(e) => { e.currentTarget.src = '/assets/logo-placeholder.png'; }}
                      />
                      <span className="font-semibold text-text">{store.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showProductList && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full max-h-[80vh] overflow-hidden flex flex-col">
            <div className="p-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-lg font-bold">Select Product</h3>
              <button
                onClick={() => setShowProductList(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {loadingProducts ? (
                <div className="space-y-2">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="p-3 border border-gray-200 rounded">
                      <div className="flex items-center gap-3">
                        <div className="w-16 h-16 bg-gray-200 rounded animate-pulse"></div>
                        <div className="flex-1">
                          <div className="h-4 bg-gray-200 rounded w-3/4 mb-2 animate-pulse"></div>
                          <div className="h-3 bg-gray-200 rounded w-1/2 animate-pulse"></div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : products.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  No products available
                </div>
              ) : (
                <div className="space-y-2">
                  {products.map((product) => (
                    <button
                      key={product.id}
                      onClick={() => handleSendProductClick(product.id, product.name)}
                      className="w-full p-3 border border-gray-200 rounded hover:bg-gray-50 text-left flex items-center gap-3"
                    >
                      <img
                        src={product.image_path || '/assets/product-placeholder.png'}
                        alt={product.name}
                        className="w-16 h-16 rounded object-cover shrink-0"
                        onError={(e) => { e.currentTarget.src = '/assets/product-placeholder.png'; }}
                      />
                      <span className="font-medium text-text text-sm">{product.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}