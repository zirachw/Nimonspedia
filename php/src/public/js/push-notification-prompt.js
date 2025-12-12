/**
 * Push Notification Prompt Module
 * Provides a user-friendly modal prompt for enabling push notifications
 * Similar to React's PushNotificationPrompt component
 */

class PushNotificationPrompt {
  constructor() {
    this.isSupported = 'serviceWorker' in navigator && 'PushManager' in window;
    this.isSubscribed = false;
    this.isInitialized = false;
    this.vapidPublicKey = null;
    this.serviceWorkerRegistration = null;
    this.modalElement = null;
    this.isDismissed = localStorage.getItem('push_notification_prompt_dismissed') === 'true';
  }

  async initialize() {
    if (!this.isSupported) {
      console.log('[PushPrompt] Push notifications not supported');
      return false;
    }

    if (this.isDismissed) {
      console.log('[PushPrompt] User dismissed prompt permanently');
      // Still auto-subscribe if permission already granted
      if (Notification.permission === 'granted') {
        await this.autoSubscribe();
      }
      return false;
    }

    try {
      // Register service worker
      this.serviceWorkerRegistration = await navigator.serviceWorker.register('/sw.js', {
        scope: '/'
      });
      await navigator.serviceWorker.ready;
      console.log('[PushPrompt] Service Worker registered');

      // Fetch VAPID public key
      const response = await fetch('/api/push/vapid-public-key');
      const data = await response.json();
      this.vapidPublicKey = data.data?.publicKey || data.publicKey;

      if (!this.vapidPublicKey) {
        console.error('[PushPrompt] VAPID public key not found');
        return false;
      }

      // Check subscription status
      this.isSubscribed = await this.checkSubscriptionStatus();
      this.isInitialized = true;

      // Auto-subscribe if permission already granted
      console.log('[PushPrompt] Permission status:', Notification.permission, 'Subscribed:', this.isSubscribed);
      if (Notification.permission === 'granted' && !this.isSubscribed) {
        console.log('[PushPrompt] Auto-subscribing user who already granted permission');
        try {
          await this.subscribe();
          console.log('[PushPrompt] Auto-subscribe completed successfully');
        } catch (error) {
          console.error('[PushPrompt] Auto-subscribe failed:', error);
        }
        return false; // Don't show prompt
      }

      // Show prompt after 2 seconds if not subscribed and permission not decided
      if (!this.isSubscribed && Notification.permission === 'default') {
        setTimeout(() => this.show(), 2000);
      }

      // If permission denied, log instruction
      if (Notification.permission === 'denied') {
        console.log('[PushPrompt] Permission denied. To enable notifications, please allow them in your browser settings.');
      }

      return true;
    } catch (error) {
      console.error('[PushPrompt] Initialization failed:', error);
      return false;
    }
  }

  async autoSubscribe() {
    try {
      if (!this.serviceWorkerRegistration) {
        this.serviceWorkerRegistration = await navigator.serviceWorker.register('/sw.js', {
          scope: '/'
        });
        await navigator.serviceWorker.ready;
      }

      if (!this.vapidPublicKey) {
        const response = await fetch('/api/push/vapid-public-key');
        const data = await response.json();
        this.vapidPublicKey = data.data?.publicKey || data.publicKey;
      }

      const subscribed = await this.checkSubscriptionStatus();
      if (!subscribed) {
        await this.subscribe();
      }
    } catch (error) {
      console.error('[PushPrompt] Auto-subscribe failed:', error);
    }
  }

  async checkSubscriptionStatus() {
    try {
      if (!this.serviceWorkerRegistration) {
        return false;
      }
      const subscription = await this.serviceWorkerRegistration.pushManager.getSubscription();
      console.log('[PushPrompt] Browser subscription exists:', subscription !== null);

      // If no browser subscription, definitely not subscribed
      if (!subscription) {
        return false;
      }

      // Browser has subscription - verify with server by trying to save it
      // This handles cases where browser subscribed but server doesn't have record
      try {
        await this.sendSubscriptionToServer(subscription);
        console.log('[PushPrompt] Subscription verified/synced with server');
        return true;
      } catch (error) {
        console.error('[PushPrompt] Failed to verify subscription with server:', error);
        // If sync fails, consider not subscribed so we can retry
        return false;
      }
    } catch (error) {
      console.error('[PushPrompt] Failed to check subscription:', error);
      return false;
    }
  }

  show() {
    if (this.modalElement || this.isDismissed || this.isSubscribed) {
      return;
    }

    // Create modal HTML
    const modalHTML = `
      <div id="push-prompt-overlay" class="push-prompt-overlay"></div>
      <div id="push-prompt-modal" class="push-prompt-modal">
        <div class="push-prompt-header">
          <div class="push-prompt-icon">
            <svg class="bell-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/>
            </svg>
          </div>
        </div>

        <h3 class="push-prompt-title">Aktifkan Notifikasi Push</h3>
        <p class="push-prompt-subtitle">Dapatkan pemberitahuan instant untuk:</p>

        <div class="push-prompt-features">
          <div class="feature-item">
            <span class="feature-emoji">💬</span>
            <div class="feature-text">
              <p class="feature-title">Pesan Chat Baru</p>
              <p class="feature-desc">Balas pesan dengan cepat dari pembeli atau penjual</p>
            </div>
          </div>

          <div class="feature-item">
            <span class="feature-emoji">🔨</span>
            <div class="feature-text">
              <p class="feature-title">Update Lelang</p>
              <p class="feature-desc">Tahu jika bid Anda dikalahkan</p>
            </div>
          </div>

          <div class="feature-item">
            <span class="feature-emoji">📦</span>
            <div class="feature-text">
              <p class="feature-title">Status Pesanan</p>
              <p class="feature-desc">Update pengiriman dan pesanan Anda</p>
            </div>
          </div>
        </div>

        <div class="push-prompt-info">
          <p>💡 Notifikasi akan tetap muncul meskipun browser tertutup</p>
        </div>

        <div id="push-prompt-error" class="push-prompt-error" style="display: none;"></div>

        <div class="push-prompt-actions">
          <button id="push-prompt-enable" class="btn-enable">
            <span class="btn-text">Aktifkan Notifikasi</span>
            <span class="btn-spinner" style="display: none;">
              <svg class="spinner" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Mengaktifkan...
            </span>
          </button>

          <div class="push-prompt-secondary">
            <button id="push-prompt-remind" class="btn-secondary">Ingatkan Nanti</button>
            <button id="push-prompt-dismiss" class="btn-secondary">Jangan Tampilkan Lagi</button>
          </div>
        </div>
      </div>
    `;

    // Insert modal into DOM
    const modalContainer = document.createElement('div');
    modalContainer.id = 'push-prompt-container';
    modalContainer.innerHTML = modalHTML;
    document.body.appendChild(modalContainer);

    this.modalElement = document.getElementById('push-prompt-modal');

    // Setup event listeners
    document.getElementById('push-prompt-enable').addEventListener('click', () => this.handleEnable());
    document.getElementById('push-prompt-remind').addEventListener('click', () => this.handleRemindLater());
    document.getElementById('push-prompt-dismiss').addEventListener('click', () => this.handleDismiss());
  }

  hide() {
    const container = document.getElementById('push-prompt-container');
    if (container) {
      container.remove();
      this.modalElement = null;
    }
  }

  async handleEnable() {
    const enableBtn = document.getElementById('push-prompt-enable');
    const btnText = enableBtn.querySelector('.btn-text');
    const btnSpinner = enableBtn.querySelector('.btn-spinner');
    const errorDiv = document.getElementById('push-prompt-error');

    // Show loading state
    enableBtn.disabled = true;
    btnText.style.display = 'none';
    btnSpinner.style.display = 'flex';
    errorDiv.style.display = 'none';

    try {
      // Request permission
      const permission = await Notification.requestPermission();

      if (permission !== 'granted') {
        throw new Error('Notification permission denied. Please enable it in browser settings.');
      }

      // Subscribe to push
      const success = await this.subscribe();

      if (success) {
        if (typeof showToast === 'function') {
          showToast('Notifikasi berhasil diaktifkan!', 'success');
        }
        this.hide();
      } else {
        throw new Error('Failed to subscribe to push notifications');
      }
    } catch (error) {
      console.error('[PushPrompt] Enable failed:', error);
      errorDiv.textContent = error.message || 'Gagal mengaktifkan notifikasi. Silakan coba lagi.';
      errorDiv.style.display = 'block';
    } finally {
      // Reset button state
      enableBtn.disabled = false;
      btnText.style.display = 'inline';
      btnSpinner.style.display = 'none';
    }
  }

  async subscribe() {
    try {
      if (!this.serviceWorkerRegistration || !this.vapidPublicKey) {
        throw new Error('Service worker or VAPID key not initialized');
      }

      // Check for existing subscription
      let subscription = await this.serviceWorkerRegistration.pushManager.getSubscription();

      if (!subscription) {
        // Create new subscription
        subscription = await this.serviceWorkerRegistration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: this.urlBase64ToUint8Array(this.vapidPublicKey)
        });
        console.log('[PushPrompt] New subscription created');
      } else {
        console.log('[PushPrompt] Using existing subscription');
      }

      // Send to server
      await this.sendSubscriptionToServer(subscription);
      this.isSubscribed = true;

      return true;
    } catch (error) {
      console.error('[PushPrompt] Subscribe failed:', error);
      throw error;
    }
  }

  async sendSubscriptionToServer(subscription) {
    const subscriptionJSON = subscription.toJSON();

    console.log('[PushPrompt] Sending subscription to server...', {
      endpoint: subscriptionJSON.endpoint,
      hasKeys: !!subscriptionJSON.keys
    });

    const response = await fetch('/api/push/subscribe', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify({
        endpoint: subscriptionJSON.endpoint,
        keys: {
          p256dh: subscriptionJSON.keys?.p256dh || '',
          auth: subscriptionJSON.keys?.auth || ''
        }
      })
    });

    console.log('[PushPrompt] Server response:', {
      status: response.status,
      statusText: response.statusText,
      ok: response.ok
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
      console.error('[PushPrompt] Server error:', errorData);
      throw new Error(errorData.message || `Failed to save subscription (${response.status})`);
    }

    const responseData = await response.json();
    console.log('[PushPrompt] Subscription saved to server:', responseData);
  }

  handleRemindLater() {
    console.log('[PushPrompt] User chose to be reminded later');
    this.hide();
  }

  handleDismiss() {
    console.log('[PushPrompt] User dismissed permanently');
    localStorage.setItem('push_notification_prompt_dismissed', 'true');
    this.isDismissed = true;
    this.hide();
  }

  urlBase64ToUint8Array(base64String) {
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
}

// Auto-initialize on DOM ready
let pushPromptInstance = null;

function initPushNotificationPrompt() {
  if (!pushPromptInstance) {
    pushPromptInstance = new PushNotificationPrompt();
    pushPromptInstance.initialize();
  }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initPushNotificationPrompt);
} else {
  initPushNotificationPrompt();
}
