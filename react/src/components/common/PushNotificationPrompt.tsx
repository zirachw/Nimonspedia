import { useState, useEffect } from 'react';
import { usePushNotification } from '@/hooks/usePushNotification';
import { useAuth } from '@/context/AuthContext';

export const PushNotificationPrompt: React.FC = () => {
  const { isSupported, isSubscribed, permission, subscribe, isLoading, error } = usePushNotification();
  const { user } = useAuth();
  const [isDismissed, setIsDismissed] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [subscribing, setSubscribing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const autoSubscribe = async () => {
      if (isSupported && !isSubscribed && !isLoading && permission === 'granted' && user) {
        console.log('[PushPrompt] Auto-subscribing user who already granted permission');
        await subscribe();
      }
    };
    autoSubscribe();
  }, [isSupported, isSubscribed, isLoading, permission, user, subscribe]);

  useEffect(() => {
    const dismissed = localStorage.getItem('push_notification_prompt_dismissed');
    if (dismissed) {
      setIsDismissed(true);
      return;
    }

    const timer = setTimeout(() => {
      if (isSupported && !isSubscribed && permission !== 'denied' && permission !== 'granted') {
        setIsVisible(true);
      }
    }, 2000);

    return () => clearTimeout(timer);
  }, [isSupported, isSubscribed, permission]);

  const handleEnable = async () => {
    setSubscribing(true);
    setErrorMessage(null);

    const success = await subscribe();

    setSubscribing(false);

    if (success) {
      setIsVisible(false);
    } else {
      setErrorMessage(error || 'Gagal mengaktifkan notifikasi. Silakan coba lagi.');
    }
  };

  const handleDismiss = () => {
    setIsVisible(false);
    setIsDismissed(true);
    localStorage.setItem('push_notification_prompt_dismissed', 'true');
  };

  const handleRemindLater = () => {
    setIsVisible(false);
  };

  if (!isVisible || isDismissed) {
    return null;
  }

  return (
    <>
      <div className="fixed inset-0 bg-black/70 z-40 animate-fadeIn" />

      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 animate-slideUp">
          <div className="flex justify-center mb-4">
            <div className="bg-green-100 rounded-full p-4">
              <svg
                className="w-12 h-12 text-green-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                />
              </svg>
            </div>
          </div>

          <h3 className="text-xl font-bold text-gray-900 text-center mb-2">
            Aktifkan Notifikasi Push
          </h3>

          <p className="text-gray-600 text-center mb-6">
            Dapatkan pemberitahuan instant untuk:
          </p>

          <div className="space-y-3 mb-6">
            <div className="flex items-start space-x-3">
              <span className="text-2xl shrink-0">💬</span>
              <div>
                <p className="text-sm font-medium text-gray-900">Pesan Chat Baru</p>
                <p className="text-xs text-gray-500">Balas pesan dengan cepat dari pembeli atau penjual</p>
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <span className="text-2xl shrink-0">🔨</span>
              <div>
                <p className="text-sm font-medium text-gray-900">Update Lelang</p>
                <p className="text-xs text-gray-500">Tahu jika bid Anda dikalahkan</p>
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <span className="text-2xl shrink-0">📦</span>
              <div>
                <p className="text-sm font-medium text-gray-900">Status Pesanan</p>
                <p className="text-xs text-gray-500">Update pengiriman dan pesanan Anda</p>
              </div>
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-6">
            <p className="text-xs text-blue-800 text-center">
              💡 Notifikasi akan tetap muncul meskipun browser tertutup
            </p>
          </div>

          {errorMessage && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
              <p className="text-sm text-red-800 text-center">{errorMessage}</p>
            </div>
          )}

          <div className="space-y-2">
            <button
              onClick={handleEnable}
              disabled={subscribing || isLoading}
              className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-semibold py-3 px-4 rounded-lg transition-colors flex items-center justify-center"
            >
              {subscribing || isLoading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Mengaktifkan...
                </>
              ) : (
                'Aktifkan Notifikasi'
              )}
            </button>

            <div className="flex space-x-2">
              <button
                onClick={handleRemindLater}
                disabled={subscribing || isLoading}
                className="flex-1 bg-gray-100 hover:bg-gray-200 disabled:bg-gray-100 disabled:cursor-not-allowed text-gray-700 font-medium py-2 px-4 rounded-lg transition-colors text-sm"
              >
                Ingatkan Nanti
              </button>
              <button
                onClick={handleDismiss}
                disabled={subscribing || isLoading}
                className="flex-1 bg-gray-100 hover:bg-gray-200 disabled:bg-gray-100 disabled:cursor-not-allowed text-gray-700 font-medium py-2 px-4 rounded-lg transition-colors text-sm"
              >
                Jangan Tampilkan Lagi
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
