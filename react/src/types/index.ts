export interface User {
  id: number;
  email: string;
  role: 'BUYER' | 'SELLER' | 'ADMIN';
  full_name: string;
  balance?: number;
  store_logo?: string;
}

export interface FeatureFlags {
  checkout_enabled: boolean;
  chat_enabled: boolean;
  auction_enabled: boolean;
}

export interface CartItem {
  id: number;
  product_id: number;
  product_name: string;
  price: number;
  quantity: number;
  image?: string;
}

export interface CartInfo {
  count: number;
  items: CartItem[];
}

export interface StoreInfo {
  id: number;
  name: string;
  logo?: string;
  balance: number;
}
