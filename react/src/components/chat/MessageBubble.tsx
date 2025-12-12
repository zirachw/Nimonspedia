import { memo } from 'react';
import type { ChatMessage } from '@/types/chat';

interface MessageBubbleProps {
  message: ChatMessage;
  isMine: boolean;
  formatMessageTime: (timestamp: string) => string;
}

const MessageBubble = memo(({ message, isMine, formatMessageTime }: MessageBubbleProps) => {
  if (message.message_type === 'text') {
    return (
      <div className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
        <div className={`max-w-[70%] ${isMine ? 'order-2' : 'order-1'}`}>
          <div
            className={`px-4 py-2 rounded-lg ${
              isMine
                ? 'bg-primary'
                : 'bg-white border border-gray-200'
            }`}
          >
            <p className={`text-sm wrap-break-word ${isMine ? 'text-white' : 'text-gray-900'}`}>
              {message.content}
            </p>
          </div>
          <div className={`flex items-center gap-1 mt-1 ${isMine ? 'justify-end' : 'justify-start'}`}>
            <p className="text-xs text-gray-500">
              {formatMessageTime(message.created_at)}
            </p>
            {isMine && (
              <span className={`text-xs ${message.is_read ? 'text-blue-500' : 'text-gray-500'}`}>
                ✓✓
              </span>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (message.message_type === 'image') {
    return (
      <div className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
        <div className={`max-w-[70%] ${isMine ? 'order-2' : 'order-1'}`}>
          <img
            src={message.content}
            alt="Shared"
            className="max-w-[300px] w-full rounded cursor-pointer"
            onClick={() => window.open(message.content, '_blank')}
            onError={(e) => {
              e.currentTarget.src = '/assets/product-placeholder.png';
            }}
          />
          <div className={`flex items-center gap-1 mt-1 ${isMine ? 'justify-end' : 'justify-start'}`}>
            <p className="text-xs text-gray-500">
              {formatMessageTime(message.created_at)}
            </p>
            {isMine && (
              <span className={`text-xs ${message.is_read ? 'text-blue-500' : 'text-gray-500'}`}>
                ✓✓
              </span>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (message.message_type === 'item_preview' && message.product_id) {
    return (
      <div className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
        <div className={`max-w-[70%] ${isMine ? 'order-2' : 'order-1'}`}>
          <a
            href={`/products/${message.product_id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="block max-w-[280px] bg-yellow-50 border border-yellow-200 rounded-lg overflow-hidden no-underline hover:shadow-md transition-shadow"
          >
            {message.product_image && (
              <img
                src={message.product_image}
                alt={message.content}
                className="w-full h-32 object-cover"
                onError={(e) => {
                  e.currentTarget.src = '/assets/product-placeholder.png';
                }}
              />
            )}
            <div className="p-3">
              <div className="flex items-center gap-2 mb-2">
                <svg className="w-4 h-4 text-yellow-700 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
                <span className="text-xs font-semibold text-yellow-700">Product</span>
              </div>
              <p className="text-sm font-medium text-gray-900 truncate mb-1">{message.content}</p>
              <p className="text-xs text-yellow-600">Klik untuk lihat detail</p>
            </div>
          </a>
          <div className={`flex items-center gap-1 mt-1 ${isMine ? 'justify-end' : 'justify-start'}`}>
            <p className="text-xs text-gray-500">
              {formatMessageTime(message.created_at)}
            </p>
            {isMine && (
              <span className={`text-xs ${message.is_read ? 'text-blue-500' : 'text-gray-500'}`}>
                ✓✓
              </span>
            )}
          </div>
        </div>
      </div>
    );
  }

  return null;
});

MessageBubble.displayName = 'MessageBubble';

export default MessageBubble;