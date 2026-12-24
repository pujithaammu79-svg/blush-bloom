import { useState } from 'react';
import { Bell, BellRing, ExternalLink, MapPin, MessageCircle, Volume2, VolumeX } from 'lucide-react';
import { removeCustomRequest, updateCustomRequestStatus } from '../../lib/firestore';
import { buildAdminReplyMessage, buildWhatsAppUrl } from '../../lib/whatsapp';
import { CustomRequest, CustomRequestStatus } from '../../types';
import { InlineDeleteButton } from './InlineDeleteButton';

interface AdminRequestsTabProps {
  requests: CustomRequest[];
  notificationPermission: NotificationPermission | 'unsupported';
  isRinging: boolean;
  onEnableAlerts: () => Promise<void>;
  onTestRing: () => void;
  onStopRing: () => void;
  onChanged: () => Promise<void>;
}

const STATUS_OPTIONS: CustomRequestStatus[] = [
  'new',
  'contacted',
  'in_progress',
  'completed',
  'archived',
];

const STATUS_LABELS: Record<CustomRequestStatus, string> = {
  new: 'New Order',
  contacted: 'Confirmed',
  in_progress: 'In Progress',
  completed: 'Completed',
  archived: 'Archived',
};

function parseOrderNotes(raw: string): {
  deliveryLocation: string;
  mapUrl: string;
  notes: string;
} {
  let deliveryLocation = '';
  let mapUrl = '';
  const extraLines: string[] = [];

  for (const line of (raw || '').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith('Delivery Location:')) {
      deliveryLocation = trimmed.replace('Delivery Location:', '').trim();
    } else if (trimmed.startsWith('Map Pin:')) {
      const candidate = trimmed.replace('Map Pin:', '').trim();
      if (candidate.startsWith('https://') || candidate.startsWith('http://')) {
        mapUrl = candidate;
      }
    } else if (trimmed.startsWith('Notes:')) {
      extraLines.push(trimmed.replace('Notes:', '').trim());
    } else {
      extraLines.push(trimmed);
    }
  }

  return { deliveryLocation, mapUrl, notes: extraLines.join(' ') };
}

export function AdminRequestsTab({
  requests,
  notificationPermission,
  isRinging,
  onEnableAlerts,
  onTestRing,
  onStopRing,
  onChanged,
}: AdminRequestsTabProps) {
  const [filter, setFilter] = useState<'all' | CustomRequestStatus>('all');
  const [error, setError] = useState<string | null>(null);

  const visible =
    filter === 'all' ? requests : requests.filter((r) => r.status === filter);

  const handleStatus = async (id: string, status: CustomRequestStatus) => {
    setError(null);
    try {
      await updateCustomRequestStatus(id, status);
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update order status.');
    }
  };

  const handleDelete = async (req: CustomRequest) => {
    try {
      await removeCustomRequest(req.id);
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete order.');
    }
  };

  const formatDateTime = (val: CustomRequest['createdAt']) => {
    if (!val) return '';
    if (typeof val === 'object' && 'toDate' in val && typeof val.toDate === 'function') {
      return val.toDate().toLocaleString([], {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    }
    return '';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-3xl sm:text-4xl font-semibold">Incoming Orders</h2>
          <p className="text-sm text-[#45343A]/70 dark:text-[#F7ECEE]/70">
            Orders placed on the website appear here live with a 15-second ring alert and delivery
            location details.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {notificationPermission !== 'granted' ? (
            <button
              type="button"
              onClick={() => {
                void onEnableAlerts();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#C98294] hover:bg-[#A95F73] text-white text-xs font-medium cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>Enable Order Alerts</span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#A8B5A0]/20 text-[#4C6242] dark:text-[#B5C2AD] text-xs font-medium">
              <BellRing className="w-3.5 h-3.5" />
              <span>Alerts On</span>
            </span>
          )}

          {isRinging ? (
            <button
              type="button"
              onClick={onStopRing}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#A95F73] text-white text-xs font-medium cursor-pointer"
            >
              <VolumeX className="w-3.5 h-3.5" />
              <span>Stop Ringing</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onTestRing}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#45343A]/20 dark:border-[#F7ECEE]/20 bg-white dark:bg-[#261C21] hover:border-[#C98294] text-xs font-medium cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5 text-[#A95F73]" />
              <span>Test 15s Ring</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap cursor-pointer ${
            filter === 'all'
              ? 'bg-[#45343A] dark:bg-[#F8DDE3] text-white dark:text-[#1B1317]'
              : 'bg-white dark:bg-[#261C21] text-[#45343A]/75 dark:text-[#F7ECEE]/75'
          }`}
        >
          All ({requests.length})
        </button>
        {STATUS_OPTIONS.map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setFilter(status)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap cursor-pointer ${
              filter === status
                ? 'bg-[#45343A] dark:bg-[#F8DDE3] text-white dark:text-[#1B1317]'
                : 'bg-white dark:bg-[#261C21] text-[#45343A]/75 dark:text-[#F7ECEE]/75'
            }`}
          >
            {STATUS_LABELS[status]} ({requests.filter((r) => r.status === status).length})
          </button>
        ))}
      </div>

      {error && (
        <p className="text-xs text-[#A95F73] bg-[#F8DDE3]/50 dark:bg-[#3A232B] px-4 py-3 rounded-xl">
          {error}
        </p>
      )}

      {visible.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#261C21] p-10 text-center text-sm text-[#45343A]/65 dark:text-[#F7ECEE]/65">
          No orders in this view yet. When a customer places an order on the website, it will appear
          here immediately and ring for 15 seconds.
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((req) => {
            const parsed = parseOrderNotes(req.additionalRequirements);
            const replyUrl = buildWhatsAppUrl(
              req.whatsappNumber,
              buildAdminReplyMessage(req.customerName, req.preferredFlowers || req.bouquetType)
            );
            return (
              <div
                key={req.id}
                className={`rounded-2xl bg-white dark:bg-[#261C21] p-6 shadow-[0_10px_28px_-20px_rgba(69,52,58,0.18)] space-y-4 ${
                  req.status === 'new' ? 'ring-2 ring-[#C98294]/50' : ''
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-display text-2xl font-semibold">{req.customerName}</h3>
                      {req.status === 'new' && (
                        <span className="text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#C98294] text-white">
                          New
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#45343A]/65 dark:text-[#F7ECEE]/65 tabular-nums">
                      Ref #{req.id.slice(0, 8).toUpperCase()} · {req.whatsappNumber}
                      {formatDateTime(req.createdAt) ? ` · ${formatDateTime(req.createdAt)}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={req.status}
                      onChange={(e) =>
                        handleStatus(req.id, e.target.value as CustomRequestStatus)
                      }
                      aria-label={`Status for ${req.customerName}`}
                      className="rounded-full bg-[#FFF8F3] dark:bg-[#1E1519] border border-[#45343A]/15 dark:border-[#F7ECEE]/15 px-3 py-1.5 text-xs font-medium focus:border-[#C98294] focus:outline-none"
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {STATUS_LABELS[s]}
                        </option>
                      ))}
                    </select>
                    <InlineDeleteButton
                      label={`Delete order from ${req.customerName}`}
                      onConfirm={() => handleDelete(req)}
                    />
                  </div>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs pt-2 border-t border-[#45343A]/8 dark:border-[#F7ECEE]/8">
                  <div>
                    <dt className="text-[#45343A]/55 dark:text-[#F7ECEE]/55">Category</dt>
                    <dd className="font-medium mt-0.5">{req.bouquetType}</dd>
                  </div>
                  <div>
                    <dt className="text-[#45343A]/55 dark:text-[#F7ECEE]/55">Bouquet / Flowers</dt>
                    <dd className="font-medium mt-0.5">{req.preferredFlowers}</dd>
                  </div>
                  <div>
                    <dt className="text-[#45343A]/55 dark:text-[#F7ECEE]/55">Colours</dt>
                    <dd className="font-medium mt-0.5">{req.preferredColours}</dd>
                  </div>
                  <div>
                    <dt className="text-[#45343A]/55 dark:text-[#F7ECEE]/55">Quantity / Occasion</dt>
                    <dd className="font-medium mt-0.5 tabular-nums">
                      {req.quantity} · {req.occasion}
                    </dd>
                  </div>
                </dl>

                {(parsed.deliveryLocation || parsed.mapUrl) && (
                  <div className="rounded-xl bg-[#F8DDE3]/35 dark:bg-[#312128] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-[#A95F73] dark:text-[#F8DDE3] shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium text-[#45343A] dark:text-[#F7ECEE]">
                          Delivery Location
                        </p>
                        <p className="text-[#45343A]/80 dark:text-[#F7ECEE]/80 mt-0.5">
                          {parsed.deliveryLocation || 'Location pinned on map'}
                        </p>
                      </div>
                    </div>
                    {parsed.mapUrl && (
                      <a
                        href={parsed.mapUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white dark:bg-[#261C21] border border-[#C98294]/40 text-[#A95F73] dark:text-[#F8DDE3] font-medium whitespace-nowrap hover:bg-[#C98294] hover:text-white transition-colors shrink-0"
                      >
                        <span>Open Map Pin</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                )}

                {parsed.notes && (
                  <p className="text-xs text-[#45343A]/75 dark:text-[#F7ECEE]/75 bg-[#FFF8F3] dark:bg-[#1E1519] rounded-xl p-3">
                    {parsed.notes}
                  </p>
                )}

                <div>
                  <a
                    href={replyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#25D366] hover:bg-[#1FB858] text-white text-xs font-medium transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Message Customer on WhatsApp</span>
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
