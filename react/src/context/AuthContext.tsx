import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import api from '@/services/api';
import type { User, FeatureFlags } from '@/types';

interface AuthContextType {
  user: User | null;
  featureFlags: FeatureFlags | null;
  loading: boolean;
  refreshFeatureFlags: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const [user, setUser] = useState<User | null>(null);
  const [featureFlags, setFeatureFlags] = useState<FeatureFlags | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchFeatureFlags = useCallback(async () => {
    try {
      const response = await api.get<{ success: boolean; data: FeatureFlags }>('/api/flags/me');
      setFeatureFlags(response.data.data);
    } catch {
      try {
        const globalResponse = await api.get<{ success: boolean; data: FeatureFlags }>('/api/flags');
        setFeatureFlags(globalResponse.data.data);
      } catch {
        setFeatureFlags({
          checkout_enabled: true,
          chat_enabled: true,
          auction_enabled: true,
        });
      }
    }
  }, []);

  const checkAuth = useCallback(async () => {
    try {
      const isAdminRoute = window.location.pathname.startsWith('/react/admin');
      const isAdminLoginPage = window.location.pathname === '/react/admin/login';

      if (isAdminRoute && !isAdminLoginPage) {
        const adminToken = localStorage.getItem('admin_token');
        if (adminToken) {
          try {
            const response = await api.get<{ success: boolean; data: User }>('/admin/me', {
              headers: { Authorization: `Bearer ${adminToken}` },
            });
            setUser(response.data.data);
            setLoading(false);
            return;
          } catch {
            localStorage.removeItem('admin_token');
          }
        }
        setUser(null);
        setLoading(false);
        window.location.href = '/react/admin/login';
        return;
      } else if (isAdminLoginPage) {
        setUser(null);
        setLoading(false);
        return;
      } else {
        try {
          const response = await api.get<{ success: boolean; data: User }>('/api/me');
          setUser(response.data.data);
        } catch {
          setUser(null);
        }
        await fetchFeatureFlags();
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [fetchFeatureFlags]);

  const logout = useCallback(async () => {
    const isAdminRoute = window.location.pathname.startsWith('/react/admin');

    if (isAdminRoute) {
      localStorage.removeItem('admin_token');
      window.location.href = '/react/admin/login';
    } else {
      try {
        await api.post('/api/logout');
      } catch {
        // Ignore
      }
      window.location.href = '/login';
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    checkAuth();
  }, [location.pathname, checkAuth]);

  return (
    <AuthContext.Provider
      value={{
        user,
        featureFlags,
        loading,
        refreshFeatureFlags: fetchFeatureFlags,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
