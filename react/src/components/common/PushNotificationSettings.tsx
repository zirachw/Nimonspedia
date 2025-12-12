import { useState, useEffect } from 'react';
import { usePushNotification } from '@/hooks/usePushNotification';

interface PushNotificationSettingsProps {
  showTitle?: boolean;
  compact?: boolean;
}

export const PushNotificationSettings: React.FC<PushNotificationSettingsProps> = ({
  showTitle = true,
  compact = false
}) => {
  const {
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
  } = usePushNotification();

  const [localPreferences, setLocalPreferences] = useState({
    chat_enabled: true,
    auction_enabled: true,
    order_enabled: true,
  });

  useEffect(() => {
    if (preferences) {
      setLocalPreferences(preferences);
    }
  }, [preferences]);

  const handleToggleSubscription = async () => {
    if (isSubscribed) {
      const success = await unsubscribe();
      if (success) {
        alert('Berhasil berhenti berlangganan notifikasi push');
      }
    } else {
      const success = await subscribe();
      if (success) {
        alert('Berhasil berlangganan notifikasi push!');
      }
    }
  };

  const handleTogglePreference = async (key: 'chat_enabled' | 'auction_enabled' | 'order_enabled') => {
    const newValue = !localPreferences[key];
    setLocalPreferences(prev => ({ ...prev, [key]: newValue }));
    
    const success = await updatePreferences({ [key]: newValue });
    if (!success) {
      // Revert on failure
      setLocalPreferences(prev => ({ ...prev, [key]: !newValue }));
      alert('Gagal mengubah pengaturan');
    }
  };

  if (!isSupported) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <p className="text-sm text-yellow-800">
          Browser Anda tidak mendukung notifikasi push.
        </p>
      </div>
    );
  }

  if (!isInitialized) {
    return (
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
        <p className="text-sm text-gray-600">
          {isLoading ? 'Memuat...' : 'Gagal menginisialisasi notifikasi push'}
        </p>
      </div>
    );
  }

  return (
    <div className={`bg-white rounded-lg ${compact ? 'p-4' : 'p-6'} border border-gray-200`}>
      {showTitle && (
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Notifikasi Push
        </h3>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
          <p className="text-sm text-red-800">{error}</p>
        </div>
      )}

      {/* Permission Status */}
      <div className="mb-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-900">Status Izin</p>
            <p className="text-xs text-gray-500 mt-1">
              {permission === 'granted' && 'Izin diberikan'}
              {permission === 'denied' && 'Izin ditolak - Aktifkan di pengaturan browser'}
              {permission === 'default' && 'Belum meminta izin'}
            </p>
          </div>
          <div className={`px-3 py-1 rounded-full text-xs font-medium ${
            permission === 'granted' ? 'bg-green-100 text-green-800' :
            permission === 'denied' ? 'bg-red-100 text-red-800' :
            'bg-gray-100 text-gray-800'
          }`}>
            {permission === 'granted' && '✓ Aktif'}
            {permission === 'denied' && '✗ Ditolak'}
            {permission === 'default' && 'Belum Diatur'}
          </div>
        </div>
      </div>

      {/* Request Permission Button */}
      {permission === 'default' && (
        <button
          onClick={requestPermission}
          disabled={isLoading}
          className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white font-medium py-2 px-4 rounded-lg transition-colors mb-4"
        >
          {isLoading ? 'Memproses...' : 'Minta Izin Notifikasi'}
        </button>
      )}

      {/* Subscribe/Unsubscribe Toggle */}
      {permission === 'granted' && (
        <>
          <div className="mb-4">
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div>
                <p className="text-sm font-medium text-gray-900">
                  Notifikasi Push
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {isSubscribed ? 'Anda akan menerima notifikasi' : 'Aktifkan untuk menerima notifikasi'}
                </p>
              </div>
              <button
                onClick={handleToggleSubscription}
                disabled={isLoading}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  isSubscribed ? 'bg-green-600' : 'bg-gray-300'
                } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    isSubscribed ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Notification Preferences */}
          {isSubscribed && preferences && (
            <div className="space-y-3">
              <p className="text-sm font-medium text-gray-900 mb-2">
                Jenis Notifikasi
              </p>

              {/* Chat Notifications */}
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <span className="text-2xl">💬</span>
                  <div>
                    <p className="text-sm font-medium text-gray-900">Chat</p>
                    <p className="text-xs text-gray-500">Pesan baru dari pembeli/penjual</p>
                  </div>
                </div>
                <button
                  onClick={() => handleTogglePreference('chat_enabled')}
                  disabled={isLoading}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    localPreferences.chat_enabled ? 'bg-green-600' : 'bg-gray-300'
                  } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      localPreferences.chat_enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* Auction Notifications */}
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <span className="text-2xl">🔨</span>
                  <div>
                    <p className="text-sm font-medium text-gray-900">Lelang</p>
                    <p className="text-xs text-gray-500">Bid Anda telah dikalahkan</p>
                  </div>
                </div>
                <button
                  onClick={() => handleTogglePreference('auction_enabled')}
                  disabled={isLoading}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    localPreferences.auction_enabled ? 'bg-green-600' : 'bg-gray-300'
                  } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      localPreferences.auction_enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* Order Notifications */}
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <span className="text-2xl">📦</span>
                  <div>
                    <p className="text-sm font-medium text-gray-900">Pesanan</p>
                    <p className="text-xs text-gray-500">Status pesanan diperbarui</p>
                  </div>
                </div>
                <button
                  onClick={() => handleTogglePreference('order_enabled')}
                  disabled={isLoading}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    localPreferences.order_enabled ? 'bg-green-600' : 'bg-gray-300'
                  } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      localPreferences.order_enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          )}

          {/* Info Box */}
          {isSubscribed && (
            <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-xs text-blue-800">
                💡 <strong>Catatan:</strong> Notifikasi akan tetap muncul meskipun browser tertutup.
                Anda dapat menonaktifkan notifikasi kapan saja.
              </p>
            </div>
          )}
        </>
      )}

      {/* Denied Permission Help */}
      {permission === 'denied' && (
        <div className="mt-4 p-3 bg-orange-50 border border-orange-200 rounded-lg">
          <p className="text-xs text-orange-800 mb-2">
            <strong>Cara mengaktifkan notifikasi:</strong>
          </p>
          <ol className="text-xs text-orange-800 list-decimal list-inside space-y-1">
            <li>Klik ikon gembok di address bar</li>
            <li>Cari "Notifikasi" atau "Notifications"</li>
            <li>Ubah menjadi "Izinkan" atau "Allow"</li>
            <li>Refresh halaman ini</li>
          </ol>
        </div>
      )}
    </div>
  );
};
