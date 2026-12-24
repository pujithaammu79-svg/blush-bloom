import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';

interface InlineDeleteButtonProps {
  onConfirm: () => void | Promise<void>;
  label: string;
}

/**
 * Two-step inline delete button that avoids browser window.confirm dialogs
 * (which can be blocked inside sandboxed iframes).
 */
export function InlineDeleteButton({ onConfirm, label }: InlineDeleteButtonProps) {
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const timer = window.setTimeout(() => setArmed(false), 3500);
    return () => window.clearTimeout(timer);
  }, [armed]);

  if (armed) {
    return (
      <button
        type="button"
        onClick={() => {
          setArmed(false);
          void onConfirm();
        }}
        className="px-3 py-1.5 rounded-full bg-[#A95F73] text-white text-[11px] font-medium whitespace-nowrap cursor-pointer"
        aria-label={`Confirm ${label}`}
      >
        Confirm Delete
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setArmed(true)}
      className="p-2 rounded-full border border-[#45343A]/15 dark:border-[#F7ECEE]/15 text-[#A95F73] hover:bg-[#F8DDE3]/60 cursor-pointer"
      aria-label={label}
      title={label}
    >
      <Trash2 className="w-3.5 h-3.5" />
    </button>
  );
}
