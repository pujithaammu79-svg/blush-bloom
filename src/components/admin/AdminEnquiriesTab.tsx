import { useState } from 'react';
import { Mail, MessageCircle } from 'lucide-react';
import { removeEnquiry, updateEnquiryStatus } from '../../lib/firestore';
import { buildAdminReplyMessage, buildWhatsAppUrl } from '../../lib/whatsapp';
import { Enquiry, EnquiryStatus } from '../../types';
import { InlineDeleteButton } from './InlineDeleteButton';

interface AdminEnquiriesTabProps {
  enquiries: Enquiry[];
  onChanged: () => Promise<void>;
}

const STATUS_OPTIONS: EnquiryStatus[] = ['new', 'replied', 'archived'];

export function AdminEnquiriesTab({ enquiries, onChanged }: AdminEnquiriesTabProps) {
  const [error, setError] = useState<string | null>(null);

  const handleStatus = async (id: string, status: EnquiryStatus) => {
    setError(null);
    try {
      await updateEnquiryStatus(id, status);
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update status.');
    }
  };

  const handleDelete = async (item: Enquiry) => {
    try {
      await removeEnquiry(item.id);
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete enquiry.');
    }
  };

  const formatDate = (val: Enquiry['createdAt']) => {
    if (!val) return '';
    if (typeof val === 'object' && 'toDate' in val && typeof val.toDate === 'function') {
      return val.toDate().toLocaleDateString();
    }
    return '';
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-semibold">Customer Enquiries</h2>
        <p className="text-sm text-[#45343A]/70 dark:text-[#F7ECEE]/70">
          Messages submitted through the Contact form.
        </p>
      </div>

      {error && (
        <p className="text-xs text-[#A95F73] bg-[#F8DDE3]/50 dark:bg-[#3A232B] px-4 py-3 rounded-xl">
          {error}
        </p>
      )}

      {enquiries.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#261C21] p-10 text-center text-sm text-[#45343A]/65 dark:text-[#F7ECEE]/65">
          No customer enquiries yet.
        </div>
      ) : (
        <div className="space-y-4">
          {enquiries.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl bg-white dark:bg-[#261C21] p-6 shadow-[0_10px_28px_-20px_rgba(69,52,58,0.18)] space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-2xl font-semibold">{item.name}</h3>
                  <p className="text-xs text-[#45343A]/65 dark:text-[#F7ECEE]/65">
                    {[item.email, item.phone, formatDate(item.createdAt)]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={item.status}
                    onChange={(e) => handleStatus(item.id, e.target.value as EnquiryStatus)}
                    className="rounded-full bg-[#FFF8F3] dark:bg-[#1E1519] border border-[#45343A]/15 dark:border-[#F7ECEE]/15 px-3 py-1.5 text-xs font-medium capitalize"
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <InlineDeleteButton
                    label={`Delete enquiry from ${item.name}`}
                    onConfirm={() => handleDelete(item)}
                  />
                </div>
              </div>
              <p className="text-sm text-[#45343A]/80 dark:text-[#F7ECEE]/80 leading-relaxed">
                {item.message}
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                {item.phone && (
                  <a
                    href={buildWhatsAppUrl(item.phone, buildAdminReplyMessage(item.name))}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#C98294] hover:bg-[#A95F73] text-white text-xs font-medium"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </a>
                )}
                {item.email && (
                  <a
                    href={`mailto:${item.email}`}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-[#45343A]/15 dark:border-[#F7ECEE]/20 text-xs font-medium hover:border-[#C98294]"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Email</span>
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
