import { useOnlineStatus } from '../hooks/usePWAInstall';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-full bg-[#45343A] dark:bg-[#F8DDE3] text-white dark:text-[#1B1317] px-4 py-2 text-xs font-medium shadow-lg">
      <span className="h-2 w-2 rounded-full bg-[#C98294] animate-pulse" />
      <span>Offline Mode — Reconnecting when online</span>
    </div>
  );
}
