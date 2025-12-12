import { useState, useEffect, useCallback } from 'react';
import { pushNotificationService } from '@/services/pushNotification';

interface UsePushNotificationReturn {
  isSupported: boolean;
  isInitialized: boolean;
  isSubscribed: boolean;
  permission: NotificationPermission;
  isLoading: boolean;
  error: string | null;
  requestPermission: () => Promise<boolean>;
  subscribe: () => Promise<boolean>;
  unsubscribe: () => Promise<boolean>;
  preferences: {
    chat_enabled: boolean;
    auction_enabled: boolean;
    order_enabled: boolean;
  } | null;
  updatePreferences: (prefs: Partial<{
    chat_enabled: boolean;
    auction_enabled: boolean;
    order_enabled: boolean;
  }>) => Promise<boolean>;
}

export const usePushNotification = (): UsePushNotificationReturn => {
  const [isSupported, setIsSupported] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [preferences, setPreferences] = useState<{
    chat_enabled: boolean;
    auction_enabled: boolean;
    order_enabled: boolean;
  } | null>(null);

  // Initialize push notification service
  useEffect(() => {
    const init = async () => {
      setIsLoading(true);
      setError(null);

      try {
        // Check support
        const supported = 'serviceWorker' in navigator && 'PushManager' in window;
        setIsSupported(supported);

        if (!supported) {
          setError('Push notifications not supported in this browser');
          setIsLoading(false);
          return;
        }

        // Initialize service
        const initialized = await pushNotificationService.initialize();
        setIsInitialized(initialized);

        if (!initialized) {
          setError('Failed to initialize push notification service');
          setIsLoading(false);
          return;
        }

        // Check current status
        const currentPermission = pushNotificationService.getPermission();
        setPermission(currentPermission);

        const subscribed = await pushNotificationService.isSubscribed();
        setIsSubscribed(subscribed);

        // Load preferences if subscribed
        if (subscribed) {
          const prefs = await pushNotificationService.getPreferences();
          setPreferences(prefs);
        }
      } catch (err: any) {
        console.error('[usePushNotification] Initialization error:', err);
        setError(err.message || 'Failed to initialize push notifications');
      } finally {
        setIsLoading(false);
      }
    };

    init();
  }, []);

  // Request permission from user
  const requestPermission = useCallback(async (): Promise<boolean> => {
    try {
      setIsLoading(true);
      setError(null);

      const newPermission = await pushNotificationService.requestPermission();
      setPermission(newPermission);

      if (newPermission === 'granted') {
        return true;
      } else if (newPermission === 'denied') {
        setError('Notification permission denied. Please enable it in browser settings.');
        return false;
      } else {
        setError('Notification permission dismissed');
        return false;
      }
    } catch (err: any) {
      console.error('[usePushNotification] Permission request error:', err);
      setError(err.message || 'Failed to request permission');
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Subscribe to push notifications
  const subscribe = useCallback(async (): Promise<boolean> => {
    console.log('[usePushNotification] Subscribe called, current state:', {
      isInitialized,
      isSupported,
      permission,
      isLoading
    });

    try {
      setIsLoading(true);
      setError(null);

      // Check if service is initialized
      if (!isInitialized) {
        console.error('[usePushNotification] Service not initialized');
        setError('Push notification service not initialized');
        return false;
      }

      // Check permission first
      if (permission !== 'granted') {
        console.log('[usePushNotification] Requesting permission...');
        const permissionGranted = await requestPermission();
        if (!permissionGranted) {
          console.log('[usePushNotification] Permission not granted');
          return false;
        }
      }

      console.log('[usePushNotification] Calling pushNotificationService.subscribe()...');
      const success = await pushNotificationService.subscribe();
      console.log('[usePushNotification] Subscribe result:', success);

      if (success) {
        setIsSubscribed(true);

        // Load preferences
        console.log('[usePushNotification] Loading preferences...');
        const prefs = await pushNotificationService.getPreferences();
        setPreferences(prefs);

        console.log('[usePushNotification] Subscribe completed successfully');
        return true;
      } else {
        setError('Failed to subscribe to push notifications');
        return false;
      }
    } catch (err: any) {
      console.error('[usePushNotification] Subscribe error:', err);
      setError(err.message || 'Failed to subscribe');
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [permission, requestPermission, isInitialized, isSupported]);

  // Unsubscribe from push notifications
  const unsubscribe = useCallback(async (): Promise<boolean> => {
    try {
      setIsLoading(true);
      setError(null);

      const success = await pushNotificationService.unsubscribe();
      
      if (success) {
        setIsSubscribed(false);
        setPreferences(null);
        return true;
      } else {
        setError('Failed to unsubscribe from push notifications');
        return false;
      }
    } catch (err: any) {
      console.error('[usePushNotification] Unsubscribe error:', err);
      setError(err.message || 'Failed to unsubscribe');
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Update notification preferences
  const updatePreferences = useCallback(async (prefs: Partial<{
    chat_enabled: boolean;
    auction_enabled: boolean;
    order_enabled: boolean;
  }>): Promise<boolean> => {
    try {
      setIsLoading(true);
      setError(null);

      const success = await pushNotificationService.updatePreferences(prefs);
      
      if (success) {
        // Reload preferences
        const updatedPrefs = await pushNotificationService.getPreferences();
        setPreferences(updatedPrefs);
        return true;
      } else {
        setError('Failed to update preferences');
        return false;
      }
    } catch (err: any) {
      console.error('[usePushNotification] Update preferences error:', err);
      setError(err.message || 'Failed to update preferences');
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    isSupported,
    isInitialized,
    isSubscribed,
    permission,
    isLoading,
    error,
    requestPermission,
    subscribe,
    unsubscribe,
    preferences,
    updatePreferences,
  };
};
