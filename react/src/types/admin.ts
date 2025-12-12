export interface AdminLoginRequest {
  email: string;
  password: string;
}

export interface AdminLoginResponse {
  success: boolean;
  data: {
    token: string;
    admin: {
      id: number;
      email: string;
      full_name: string;
    };
  };
  error?: string;
}

export interface AdminUser {
  id: number;
  email: string;
  full_name: string;
  role: 'BUYER' | 'SELLER' | 'ADMIN';
  balance: number;
  created_at: string;
  flags?: UserFlag[];
}

export interface PaginationInfo {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export type FlagName = 'checkout_enabled' | 'chat_enabled' | 'auction_enabled';

export interface FlagData {
  is_enabled: boolean;
  reason: string;
}

export type FlagFormData = Record<FlagName, FlagData>;

export interface GlobalFlag {
  feature_name: FlagName;
  is_enabled: boolean;
  reason: string | null;
}

export interface UserFlag {
  user_id: number;
  feature_name: FlagName;
  is_enabled: boolean;
  reason: string | null;
}

export interface ReviewPhoto {
  id: number;
  photo_path: string;
  display_order: number;
}

export interface Review {
  id: number;
  product_id: number;
  product_name: string;
  user_id: number;
  user_name: string;
  order_id: number;
  rating: number;
  comment: string | null;
  seller_response: string | null;
  admin_response: string | null;
  is_visible: boolean;
  is_moderated: boolean;
  created_at: string;
  updated_at: string;
  photos?: ReviewPhoto[];
}

export interface ReviewsResponse {
  success: boolean;
  data: {
    reviews: Review[];
    pagination: PaginationInfo;
  };
  error?: string;
}
