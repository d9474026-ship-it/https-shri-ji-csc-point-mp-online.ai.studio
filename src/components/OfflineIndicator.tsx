import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { Lang } from '../types';

export const OfflineIndicator: React.FC<{ lang: Lang }> = ({ lang }) => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white shadow-lg md:bottom-4">
      <WifiOff className="h-4 w-4" />
      {lang === 'hi'
        ? 'ऑफलाइन मोड — सेव की गई सेवाएं दिख रही हैं'
        : 'Offline Mode — Cached services available'}
    </div>
  );
};
