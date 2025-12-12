import api from './api';

export interface PushSubscription {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export interface PushPreferences {
  chat_enabled: boolean;
  auction_enabled: boolean;
  order_enabled: boolean;
}

class PushNotificationService {
  private vapidPublicKey: string | null = null;
  private registration: ServiceWorkerRegistration | null = null;

  async initialize(): Promise<boolean> {
    try {
      console.log('[Push] Initializing push notification service...');

      if (!('serviceWorker' in navigator)) {
        console.warn('[Push] Service Workers not supported');
        return false;
      }

      if (!('PushManager' in window)) {
        console.warn('[Push] Push API not supported');
        return false;
      }

      console.log('[Push] Registering service worker...');
      this.registration = await navigator.serviceWorker.register('/sw.js', {
        scope: '/'
      });

      console.log('[Push] Service Worker registered:', this.registration.scope);

      console.log('[Push] Waiting for service worker to be ready...');
      // Add timeout to prevent hanging in Edge
      const readyPromise = navigator.serviceWorker.ready;
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Service worker ready timeout')), 10000)
      );

      await Promise.race([readyPromise, timeoutPromise]);
      console.log('[Push] Service worker ready');

      console.log('[Push] Fetching VAPID public key...');
      const response = await api.get('/api/push/vapid-public-key');
      console.log('[Push] VAPID key response:', response.data);

      this.vapidPublicKey = response.data.data?.publicKey || response.data.publicKey;
      console.log('[Push] VAPID public key set:', this.vapidPublicKey ? 'YES' : 'NO');

      if (!this.vapidPublicKey) {
        console.error('[Push] VAPID public key is empty in response');
        return false;
      }

      console.log('[Push] Push notification service initialized successfully');

      navigator.serviceWorker.addEventListener('message', this.handleServiceWorkerMessage);

      return true;
    } catch (error: any) {
      console.error('[Push] Failed to initialize:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status
      });
      return false;
    }
  }

  private handleServiceWorkerMessage = (event: MessageEvent) => {
    if (event.data && event.data.type === 'NOTIFICATION_CLICK') {
      const url = event.data.url;
      if (url) {
        window.location.href = url;
      }
    }
  };

  async requestPermission(): Promise<NotificationPermission> {
    if (!('Notification' in window)) {
      console.warn('Notifications not supported');
      return 'denied';
    }

    const permission = await Notification.requestPermission();
    console.log('[Push] Permission status:', permission);
    return permission;
  }

  getPermission(): NotificationPermission {
    if (!('Notification' in window)) {
      return 'denied';
    }
    return Notification.permission;
  }

  async subscribe(): Promise<boolean> {
    try {
      console.log('[Push] Subscribe called');

      if (!this.registration) {
        console.error('[Push] Service worker not registered');
        return false;
      }

      if (!this.vapidPublicKey) {
        console.error('[Push] VAPID public key not available');
        return false;
      }

      const permission = this.getPermission();
      console.log('[Push] Current permission:', permission);

      if (permission !== 'granted') {
        console.warn('[Push] Permission not granted');
        return false;
      }

      console.log('[Push] Checking existing subscription...');
      let subscription = await this.registration.pushManager.getSubscription();

      if (!subscription) {
        console.log('[Push] No existing subscription, creating new one...');
        subscription = await this.registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: this.urlBase64ToUint8Array(this.vapidPublicKey) as BufferSource
        });

        console.log('[Push] New subscription created:', subscription.endpoint);
      } else {
        console.log('[Push] Already subscribed:', subscription.endpoint);
      }

      console.log('[Push] Sending subscription to server...');
      await this.sendSubscriptionToServer(subscription);
      console.log('[Push] Subscription sent to server successfully');

      return true;
    } catch (error) {
      console.error('[Push] Failed to subscribe:', error);
      return false;
    }
  }

  async unsubscribe(): Promise<boolean> {
    try {
      if (!this.registration) {
        return false;
      }

      const subscription = await this.registration.pushManager.getSubscription();
      if (!subscription) {
        return true;
      }

      await subscription.unsubscribe();

      await api.delete('/api/push/unsubscribe', {
        data: {
          endpoint: subscription.endpoint
        }
      });

      console.log('[Push] Unsubscribed successfully');
      return true;
    } catch (error) {
      console.error('[Push] Failed to unsubscribe:', error);
      return false;
    }
  }

  async isSubscribed(): Promise<boolean> {
    try {
      if (!this.registration) {
        return false;
      }

      const subscription = await this.registration.pushManager.getSubscription();
      console.log('[Push] Browser subscription exists:', subscription !== null);

      // If no browser subscription, definitely not subscribed
      if (!subscription) {
        return false;
      }

      // Browser has subscription - verify with server by trying to save it
      // This handles cases where browser subscribed but server doesn't have record
      try {
        await this.sendSubscriptionToServer(subscription);
        console.log('[Push] Subscription verified/synced with server');
        return true;
      } catch (error) {
        console.error('[Push] Failed to verify subscription with server:', error);
        // If sync fails, consider not subscribed so we can retry
        return false;
      }
    } catch (error) {
      console.error('[Push] Failed to check subscription:', error);
      return false;
    }
  }

  async getPreferences(): Promise<PushPreferences | null> {
    try {
      const response = await api.get('/api/push/preferences');
      return response.data.data;
    } catch (error) {
      console.error('[Push] Failed to get preferences:', error);
      return null;
    }
  }

  async updatePreferences(preferences: Partial<PushPreferences>): Promise<boolean> {
    try {
      await api.put('/api/push/preferences', preferences);
      return true;
    } catch (error) {
      console.error('[Push] Failed to update preferences:', error);
      return false;
    }
  }

  private async sendSubscriptionToServer(subscription: globalThis.PushSubscription): Promise<void> {
    console.log('[Push] sendSubscriptionToServer called');
    const subscriptionJSON = subscription.toJSON();

    console.log('[Push] Subscription JSON:', {
      endpoint: subscriptionJSON.endpoint,
      hasKeys: !!subscriptionJSON.keys
    });

    try {
      console.log('[Push] Posting to /api/push/subscribe...');
      const response = await api.post('/api/push/subscribe', {
        endpoint: subscriptionJSON.endpoint,
        keys: {
          p256dh: subscriptionJSON.keys?.p256dh || '',
          auth: subscriptionJSON.keys?.auth || ''
        }
      });

      console.log('[Push] Subscription sent to server, response:', response.data);
    } catch (error: any) {
      console.error('[Push] Failed to send subscription to server:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status
      });
      throw new Error(error.response?.data?.message || 'Failed to save subscription to server');
    }
  }

  private urlBase64ToUint8Array(base64String: string): Uint8Array {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding)
      .replace(/\-/g, '+')
      .replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  async showLocalNotification(title: string, options?: NotificationOptions): Promise<void> {
    if (!this.registration) {
      console.error('[Push] Service worker not registered');
      return;
    }

    if (this.getPermission() !== 'granted') {
      console.warn('[Push] Permission not granted');
      return;
    }

    await this.registration.showNotification(title, {
      icon: '/vite.svg',
      badge: '/vite.svg',
      ...options
    });
  }
}

export const pushNotificationService = new PushNotificationService();
