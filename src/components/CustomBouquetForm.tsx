import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Loader2, MessageCircle } from 'lucide-react';
import { submitCustomRequest } from '../lib/firestore';
import {
  buildCustomBouquetMessage,
  buildWhatsAppUrl,
} from '../lib/whatsapp';
import { Category, CustomBouquetFormInput } from '../types';
import { LocationPickerField } from './LocationPickerField';

interface CustomBouquetFormProps {
  categories: Category[];
  whatsappNumber: string;
}

const INITIAL_FORM: CustomBouquetFormInput = {
  customerName: '',
  whatsappNumber: '',
  bouquetType: 'Custom Bouquets',
  preferredFlowers: '',
  preferredColours: '',
  quantity: 1,
  occasion: '',
  deliveryLocation: '',
  locationMapUrl: '',
  additionalRequirements: '',
};

export function CustomBouquetForm({ categories, whatsappNumber }: CustomBouquetFormProps) {
  const [form, setForm] = useState<CustomBouquetFormInput>(INITIAL_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof CustomBouquetFormInput, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedWhatsAppUrl, setSubmittedWhatsAppUrl] = useState<string | null>(null);
  const [orderRefId, setOrderRefId] = useState<string | null>(null);

  const validate = (): boolean => {
    const next: Partial<Record<keyof CustomBouquetFormInput, string>> = {};
    if (form.customerName.trim().length < 2) {
      next.customerName = 'Please enter your name (at least 2 characters).';
    }
    const digits = form.whatsappNumber.replace(/[^\d]/g, '');
    if (digits.length < 7 || digits.length > 15) {
      next.whatsappNumber = 'Please enter a valid WhatsApp number.';
    }
    if (!form.bouquetType.trim()) {
      next.bouquetType = 'Please choose a bouquet type.';
    }
    if (form.preferredFlowers.trim().length < 2) {
      next.preferredFlowers = 'Tell us your preferred flowers (e.g., Roses, Tulips).';
    }
    if (form.preferredColours.trim().length < 2) {
      next.preferredColours = 'Share your preferred colour palette.';
    }
    if (!Number.isFinite(form.quantity) || form.quantity < 1 || form.quantity > 100) {
      next.quantity = 'Quantity must be between 1 and 100.';
    }
    if (form.occasion.trim().length < 2) {
      next.occasion = 'Please let us know the occasion.';
    }
    if ((form.deliveryLocation || '').trim().length < 3) {
      next.deliveryLocation = 'Please write your delivery location or tap Use My Location.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    const message = buildCustomBouquetMessage(form);
    const waUrl = buildWhatsAppUrl(whatsappNumber, message);

    setSubmitting(true);
    try {
      const refId = await submitCustomRequest(form);
      setOrderRefId(refId.slice(0, 8).toUpperCase());
      setSubmittedWhatsAppUrl(waUrl);
      setForm(INITIAL_FORM);
    } catch (error) {
      console.error('Custom bouquet submission error:', error);
      setSubmitError(
        'We could not save your request right now, but you can still send your custom bouquet details directly on WhatsApp below.'
      );
      setSubmittedWhatsAppUrl(waUrl);
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full rounded-xl bg-white dark:bg-[#1E1519] border border-[#45343A]/15 dark:border-[#F7ECEE]/15 px-4 py-3 text-sm text-[#45343A] dark:text-[#F7ECEE] placeholder:text-[#45343A]/40 dark:placeholder:text-[#F7ECEE]/40 focus:border-[#C98294] focus:outline-none transition-colors';

  const labelClass = 'block text-xs font-medium text-[#45343A]/85 dark:text-[#F7ECEE]/85 mb-1.5';

  return (
    <section
      id="custom-bouquets"
      className="py-20 sm:py-28 px-5 sm:px-8 bg-[#F8DDE3]/35 dark:bg-[#23191E] scroll-mt-20"
    >
      <div className="max-w-5xl mx-auto">
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-12">
          <p className="text-xs font-medium tracking-wide text-[#A95F73] dark:text-[#D99AA9]">
            Bespoke Creations
          </p>
          <h2 className="font-display text-3xl sm:text-5xl font-semibold text-[#45343A] dark:text-[#F7ECEE]">
            Dream It. Customize It. We&apos;ll Create It.
          </h2>
          <p className="text-sm sm:text-base text-[#45343A]/72 dark:text-[#F7ECEE]/72 leading-relaxed">
            Have a special bouquet in mind? Tell us your favourite flowers, colours, and
            preferences. We&apos;ll bring your imagination to life.
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.45 }}
          className="rounded-3xl bg-[#FFF8F3] dark:bg-[#2A1F24] p-6 sm:p-10 shadow-[0_22px_60px_-28px_rgba(69,52,58,0.22)]"
        >
          {submittedWhatsAppUrl && !submitError ? (
            <div className="py-8 text-center space-y-5 max-w-lg mx-auto">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#A8B5A0]/20 text-[#5B6F52] dark:text-[#B5C2AD] flex items-center justify-center">
                <CheckCircle2 className="w-7 h-7" strokeWidth={1.6} />
              </div>
              <h3 className="font-display text-3xl font-semibold text-[#45343A] dark:text-[#F7ECEE]">
                Custom Bouquet Order Received
              </h3>
              {orderRefId && (
                <p className="inline-block text-xs font-mono tracking-wider px-3 py-1 rounded-full bg-[#F8DDE3]/65 dark:bg-[#3A2730] text-[#A95F73] dark:text-[#F8DDE3]">
                  Order Ref: #{orderRefId}
                </p>
              )}
              <p className="text-sm leading-relaxed text-[#45343A]/75 dark:text-[#F7ECEE]/75">
                Thank you! Your custom order has been sent directly to Blush &amp; Bloom with your
                delivery location. We&apos;ll contact you soon to confirm colours, pricing, and
                delivery timing.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setSubmittedWhatsAppUrl(null);
                    setOrderRefId(null);
                  }}
                  className="w-full sm:w-auto px-7 py-3 rounded-full bg-[#C98294] hover:bg-[#A95F73] text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  Place Another Order
                </button>
                <a
                  href={submittedWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full border border-[#45343A]/15 dark:border-[#F7ECEE]/20 text-sm font-medium hover:border-[#25D366] hover:text-[#1FB858] transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Optional: Chat on WhatsApp</span>
                </a>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-6">
              {submitError && (
                <div className="rounded-2xl bg-[#F8DDE3]/60 dark:bg-[#3A232B] px-5 py-4 text-sm text-[#45343A] dark:text-[#F7ECEE] space-y-3">
                  <p>{submitError}</p>
                  {submittedWhatsAppUrl && (
                    <a
                      href={submittedWhatsAppUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-sm font-semibold text-[#A95F73] dark:text-[#F8DDE3] underline underline-offset-4"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Send details directly on WhatsApp</span>
                    </a>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="cb-name" className={labelClass}>
                    Customer Name *
                  </label>
                  <input
                    id="cb-name"
                    type="text"
                    required
                    maxLength={100}
                    placeholder="e.g., Ananya Sharma"
                    value={form.customerName}
                    onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                    className={inputClass}
                  />
                  {errors.customerName && (
                    <p className="mt-1 text-xs text-[#A95F73]">{errors.customerName}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="cb-phone" className={labelClass}>
                    WhatsApp Number *
                  </label>
                  <input
                    id="cb-phone"
                    type="tel"
                    required
                    maxLength={25}
                    placeholder="e.g., +91 98765 43210"
                    value={form.whatsappNumber}
                    onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
                    className={inputClass}
                  />
                  {errors.whatsappNumber && (
                    <p className="mt-1 text-xs text-[#A95F73]">{errors.whatsappNumber}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="cb-type" className={labelClass}>
                    Bouquet Type *
                  </label>
                  <select
                    id="cb-type"
                    required
                    value={form.bouquetType}
                    onChange={(e) => setForm({ ...form, bouquetType: e.target.value })}
                    className={inputClass}
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                  {errors.bouquetType && (
                    <p className="mt-1 text-xs text-[#A95F73]">{errors.bouquetType}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="cb-quantity" className={labelClass}>
                    Quantity *
                  </label>
                  <input
                    id="cb-quantity"
                    type="number"
                    min={1}
                    max={100}
                    required
                    value={form.quantity}
                    onChange={(e) =>
                      setForm({ ...form, quantity: Math.max(1, Number(e.target.value) || 1) })
                    }
                    className={`${inputClass} tabular-nums`}
                  />
                  {errors.quantity && (
                    <p className="mt-1 text-xs text-[#A95F73]">{errors.quantity}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="cb-flowers" className={labelClass}>
                    Preferred Flowers *
                  </label>
                  <input
                    id="cb-flowers"
                    type="text"
                    required
                    maxLength={200}
                    placeholder="e.g., Roses, Tulips, Sunflowers, Daisies"
                    value={form.preferredFlowers}
                    onChange={(e) => setForm({ ...form, preferredFlowers: e.target.value })}
                    className={inputClass}
                  />
                  {errors.preferredFlowers && (
                    <p className="mt-1 text-xs text-[#A95F73]">{errors.preferredFlowers}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="cb-colours" className={labelClass}>
                    Preferred Colours *
                  </label>
                  <input
                    id="cb-colours"
                    type="text"
                    required
                    maxLength={200}
                    placeholder="e.g., Soft blush pink, ivory, muted sage"
                    value={form.preferredColours}
                    onChange={(e) => setForm({ ...form, preferredColours: e.target.value })}
                    className={inputClass}
                  />
                  {errors.preferredColours && (
                    <p className="mt-1 text-xs text-[#A95F73]">{errors.preferredColours}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="cb-occasion" className={labelClass}>
                  Occasion *
                </label>
                <input
                  id="cb-occasion"
                  type="text"
                  required
                  maxLength={120}
                  placeholder="e.g., Birthday surprise, Anniversary, Graduation, Just Because"
                  value={form.occasion}
                  onChange={(e) => setForm({ ...form, occasion: e.target.value })}
                  className={inputClass}
                />
                {errors.occasion && (
                  <p className="mt-1 text-xs text-[#A95F73]">{errors.occasion}</p>
                )}
              </div>

              <LocationPickerField
                id="cb-location"
                label="Delivery Location"
                required
                value={form.deliveryLocation || ''}
                mapUrl={form.locationMapUrl || ''}
                error={errors.deliveryLocation}
                onChange={(address, mapUrl) =>
                  setForm({ ...form, deliveryLocation: address, locationMapUrl: mapUrl })
                }
              />

              <div>
                <label htmlFor="cb-notes" className={labelClass}>
                  Additional Requirements
                </label>
                <textarea
                  id="cb-notes"
                  rows={4}
                  maxLength={1000}
                  placeholder="Gift note text, preferred wrapping paper style, ribbon colour, or needed delivery date..."
                  value={form.additionalRequirements}
                  onChange={(e) => setForm({ ...form, additionalRequirements: e.target.value })}
                  className={`${inputClass} resize-none`}
                />
              </div>

              <div className="pt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <p className="text-xs text-[#45343A]/65 dark:text-[#F7ECEE]/65 max-w-sm">
                  Your order goes directly to our Admin Portal with your delivery location so we can
                  reach out to confirm design, pricing, and delivery timing.
                </p>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-[#C98294] hover:bg-[#A95F73] disabled:opacity-60 text-white text-sm font-medium whitespace-nowrap shrink-0 shadow-[0_12px_28px_-12px_rgba(201,130,148,0.75)] transition-all duration-200 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Submitting Order...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Place Custom Order</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </motion.div>
      </div>
    </section>
  );
}
