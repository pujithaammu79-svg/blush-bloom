import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, CheckCircle2, Loader2, ShoppingBag, X } from 'lucide-react';
import { submitCustomRequest } from '../lib/firestore';
import {
  buildProductOrderMessage,
  buildProductWhatsAppMessage,
  buildWhatsAppUrl,
  formatProductPrice,
} from '../lib/whatsapp';
import { Product } from '../types';
import { EditorialPhotoFrame } from './BotanicalVisuals';
import { LocationPickerField } from './LocationPickerField';
import { WhatsAppIcon } from './WhatsAppFloatingButton';

interface ProductDetailModalProps {
  product: Product | null;
  initialOrderMode?: boolean;
  whatsappNumber: string;
  currencySymbol: string;
  onClose: () => void;
}

interface ProductOrderState {
  customerName: string;
  whatsappNumber: string;
  quantity: number;
  occasion: string;
  deliveryLocation: string;
  locationMapUrl: string;
  notes: string;
}

const EMPTY_ORDER: ProductOrderState = {
  customerName: '',
  whatsappNumber: '',
  quantity: 1,
  occasion: '',
  deliveryLocation: '',
  locationMapUrl: '',
  notes: '',
};

export function ProductDetailModal({
  product,
  initialOrderMode = false,
  whatsappNumber,
  currencySymbol,
  onClose,
}: ProductDetailModalProps) {
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [orderMode, setOrderMode] = useState(initialOrderMode);
  const [orderForm, setOrderForm] = useState<ProductOrderState>(EMPTY_ORDER);
  const [orderErrors, setOrderErrors] = useState<Partial<Record<keyof ProductOrderState, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedWaUrl, setSubmittedWaUrl] = useState<string | null>(null);
  const [orderRefId, setOrderRefId] = useState<string | null>(null);

  useEffect(() => {
    setActiveImageIdx(0);
    setOrderMode(initialOrderMode);
    setOrderForm(EMPTY_ORDER);
    setOrderErrors({});
    setSubmitError(null);
    setSubmittedWaUrl(null);
    setOrderRefId(null);
  }, [product?.id, initialOrderMode]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  const images = product
    ? [product.imageUrl, ...(product.galleryUrls || [])].filter((u) => u && u.trim().length > 0)
    : [];

  const priceText = product
    ? formatProductPrice(product.price, product.priceLabel, currencySymbol)
    : '';
  const estimatedTotal =
    product && product.price > 0
      ? `${currencySymbol || '₹'}${(product.price * Math.max(1, orderForm.quantity)).toLocaleString('en-IN')}`
      : null;

  const quickWhatsappUrl = product
    ? buildWhatsAppUrl(whatsappNumber, buildProductWhatsAppMessage(product.name, priceText))
    : '#';

  const validateOrder = (): boolean => {
    const next: Partial<Record<keyof ProductOrderState, string>> = {};
    if (orderForm.customerName.trim().length < 2) {
      next.customerName = 'Please enter your name.';
    }
    const digits = orderForm.whatsappNumber.replace(/[^\d]/g, '');
    if (digits.length < 7 || digits.length > 15) {
      next.whatsappNumber = 'Please enter a valid WhatsApp number.';
    }
    if (!Number.isFinite(orderForm.quantity) || orderForm.quantity < 1 || orderForm.quantity > 100) {
      next.quantity = 'Quantity must be between 1 and 100.';
    }
    if (orderForm.deliveryLocation.trim().length < 3) {
      next.deliveryLocation = 'Please write your delivery location or tap Use My Location.';
    }
    setOrderErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleOrderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    setSubmitError(null);
    if (!validateOrder()) return;

    const message = buildProductOrderMessage({
      productName: product.name,
      categoryName: product.categoryName,
      priceText: estimatedTotal ? `${priceText} each (Est. Total: ${estimatedTotal})` : priceText,
      customerName: orderForm.customerName,
      whatsappNumber: orderForm.whatsappNumber,
      quantity: orderForm.quantity,
      occasion: orderForm.occasion,
      deliveryLocation: orderForm.deliveryLocation,
      locationMapUrl: orderForm.locationMapUrl,
      notes: orderForm.notes,
    });
    const waUrl = buildWhatsAppUrl(whatsappNumber, message);

    setSubmitting(true);
    try {
      const refId = await submitCustomRequest({
        customerName: orderForm.customerName.trim(),
        whatsappNumber: orderForm.whatsappNumber.trim(),
        bouquetType: product.categoryName.slice(0, 80) || 'Bouquet Order',
        preferredFlowers: product.name.slice(0, 200),
        preferredColours: 'As pictured in catalog',
        quantity: Math.max(1, Math.min(100, Math.round(orderForm.quantity))),
        occasion: orderForm.occasion.trim() || 'Direct Bouquet Order',
        deliveryLocation: orderForm.deliveryLocation.trim(),
        locationMapUrl: orderForm.locationMapUrl.trim(),
        additionalRequirements: orderForm.notes.trim(),
      });
      setOrderRefId(refId.slice(0, 8).toUpperCase());
      setSubmittedWaUrl(waUrl);
    } catch (err) {
      console.error('Order submission error:', err);
      setSubmitError(
        'Could not save your order online right now, but you can still send your order details directly on WhatsApp below.'
      );
      setSubmittedWaUrl(waUrl);
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full rounded-xl bg-white dark:bg-[#1E1519] border border-[#45343A]/15 dark:border-[#F7ECEE]/15 px-3.5 py-2.5 text-sm text-[#45343A] dark:text-[#F7ECEE] placeholder:text-[#45343A]/40 dark:placeholder:text-[#F7ECEE]/40 focus:border-[#C98294] focus:outline-none transition-colors';

  return (
    <AnimatePresence>
      {product && (
        <motion.div
          key="product-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B1317]/60 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-modal-title"
        >
          <motion.div
            key={product.id}
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-3xl bg-[#FFF8F3] dark:bg-[#261C21] text-[#45343A] dark:text-[#F7ECEE] shadow-[0_32px_80px_-24px_rgba(27,19,23,0.45)] grid grid-cols-1 md:grid-cols-2"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close bouquet details"
              className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-white/88 dark:bg-[#1B1317]/85 text-[#45343A] dark:text-[#F7ECEE] flex items-center justify-center hover:bg-white dark:hover:bg-[#1B1317] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Gallery column */}
            <div className="flex flex-col bg-[#F8DDE3]/35 dark:bg-[#1E161A] p-3 sm:p-4">
              <EditorialPhotoFrame
                src={images[activeImageIdx] || ''}
                alt={product.name}
                label={product.name}
                sublabel="Upload this bouquet photograph inside /admin"
                className="aspect-[4/5] w-full rounded-2xl"
                variant="blush"
              />
              {images.length > 1 && (
                <div className="flex items-center gap-2 p-3 overflow-x-auto">
                  {images.map((url, idx) => (
                    <button
                      key={`${url}-${idx}`}
                      type="button"
                      onClick={() => setActiveImageIdx(idx)}
                      className={`w-14 h-14 rounded-xl overflow-hidden shrink-0 border-[3px] transition-colors cursor-pointer ${
                        idx === activeImageIdx
                          ? 'border-[#C98294]'
                          : 'border-[#C98294]/50 dark:border-[#D99AA9]/45 opacity-85 hover:opacity-100 hover:border-[#C98294]'
                      }`}
                    >
                      <img
                        src={url}
                        alt={`${product.name} view ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right column: Details OR Order Form */}
            <div className="p-6 sm:p-8 flex flex-col justify-between gap-5">
              {submittedWaUrl && !submitError ? (
                <div className="my-auto py-6 text-center space-y-4">
                  <div className="w-14 h-14 mx-auto rounded-full bg-[#A8B5A0]/20 text-[#5B6F52] dark:text-[#B5C2AD] flex items-center justify-center">
                    <CheckCircle2 className="w-7 h-7" strokeWidth={1.6} />
                  </div>
                  <h3 className="font-display text-3xl font-semibold">Order Placed Successfully!</h3>
                  {orderRefId && (
                    <p className="inline-block text-xs font-mono tracking-wider px-3 py-1 rounded-full bg-[#F8DDE3]/65 dark:bg-[#3A2730] text-[#A95F73] dark:text-[#F8DDE3]">
                      Order Ref: #{orderRefId}
                    </p>
                  )}
                  <p className="text-sm leading-relaxed text-[#45343A]/75 dark:text-[#F7ECEE]/75">
                    Thank you, <strong>{orderForm.customerName}</strong>! Your order for{' '}
                    <strong>
                      {orderForm.quantity} × {product.name}
                    </strong>{' '}
                    has been received directly by Blush &amp; Bloom with your delivery location. We
                    will reach out to confirm final delivery timing and payment details.
                  </p>
                  <div className="flex flex-col gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={onClose}
                      className="w-full py-3.5 px-6 rounded-full bg-[#C98294] hover:bg-[#A95F73] text-white text-sm font-medium transition-colors cursor-pointer"
                    >
                      Done
                    </button>
                    <a
                      href={submittedWaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-full border border-[#45343A]/15 dark:border-[#F7ECEE]/20 hover:border-[#25D366] hover:text-[#1FB858] text-xs font-medium transition-colors"
                    >
                      <WhatsAppIcon className="w-3.5 h-3.5" />
                      <span>Optional: Share Order on WhatsApp</span>
                    </a>
                  </div>
                </div>
              ) : orderMode ? (
                <form onSubmit={handleOrderSubmit} noValidate className="space-y-4">
                  <div className="space-y-1.5 pr-8">
                    <button
                      type="button"
                      onClick={() => setOrderMode(false)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#A95F73] dark:text-[#D99AA9] hover:underline cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Back to details</span>
                    </button>
                    <h2
                      id="product-modal-title"
                      className="font-display text-2xl sm:text-3xl font-semibold leading-tight"
                    >
                      Order {product.name}
                    </h2>
                    <p className="text-xs text-[#45343A]/70 dark:text-[#F7ECEE]/70">
                      {priceText}
                      {estimatedTotal && orderForm.quantity > 1 && (
                        <>
                          <span className="mx-1.5 opacity-50">·</span>
                          <span className="font-medium text-[#45343A] dark:text-[#F7ECEE]">
                            Est. total: {estimatedTotal}
                          </span>
                        </>
                      )}
                    </p>
                  </div>

                  {submitError && (
                    <div className="rounded-xl bg-[#F8DDE3]/60 dark:bg-[#3A232B] px-3.5 py-3 text-xs space-y-2">
                      <p>{submitError}</p>
                      {submittedWaUrl && (
                        <a
                          href={submittedWaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 font-semibold text-[#1FB858] underline"
                        >
                          <WhatsAppIcon className="w-3.5 h-3.5" />
                          <span>Send order directly on WhatsApp</span>
                        </a>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="ord-name" className="block text-xs font-medium mb-1">
                        Your Name *
                      </label>
                      <input
                        id="ord-name"
                        type="text"
                        required
                        maxLength={100}
                        placeholder="Your full name"
                        value={orderForm.customerName}
                        onChange={(e) => setOrderForm({ ...orderForm, customerName: e.target.value })}
                        className={inputClass}
                      />
                      {orderErrors.customerName && (
                        <p className="mt-1 text-[11px] text-[#A95F73]">{orderErrors.customerName}</p>
                      )}
                    </div>
                    <div>
                      <label htmlFor="ord-phone" className="block text-xs font-medium mb-1">
                        WhatsApp Number *
                      </label>
                      <input
                        id="ord-phone"
                        type="tel"
                        required
                        maxLength={25}
                        placeholder="+91 98765 43210"
                        value={orderForm.whatsappNumber}
                        onChange={(e) =>
                          setOrderForm({ ...orderForm, whatsappNumber: e.target.value })
                        }
                        className={inputClass}
                      />
                      {orderErrors.whatsappNumber && (
                        <p className="mt-1 text-[11px] text-[#A95F73]">
                          {orderErrors.whatsappNumber}
                        </p>
                      )}
                    </div>
                    <div>
                      <label htmlFor="ord-qty" className="block text-xs font-medium mb-1">
                        Quantity *
                      </label>
                      <input
                        id="ord-qty"
                        type="number"
                        min={1}
                        max={100}
                        required
                        value={orderForm.quantity}
                        onChange={(e) =>
                          setOrderForm({
                            ...orderForm,
                            quantity: Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                        className={`${inputClass} tabular-nums`}
                      />
                      {orderErrors.quantity && (
                        <p className="mt-1 text-[11px] text-[#A95F73]">{orderErrors.quantity}</p>
                      )}
                    </div>
                    <div>
                      <label htmlFor="ord-occasion" className="block text-xs font-medium mb-1">
                        Occasion
                      </label>
                      <input
                        id="ord-occasion"
                        type="text"
                        maxLength={120}
                        placeholder="e.g., Birthday, Anniversary"
                        value={orderForm.occasion}
                        onChange={(e) => setOrderForm({ ...orderForm, occasion: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <LocationPickerField
                    id="ord-location"
                    label="Delivery Location"
                    required
                    compact
                    value={orderForm.deliveryLocation}
                    mapUrl={orderForm.locationMapUrl}
                    error={orderErrors.deliveryLocation}
                    onChange={(address, mapUrl) =>
                      setOrderForm({
                        ...orderForm,
                        deliveryLocation: address,
                        locationMapUrl: mapUrl,
                      })
                    }
                  />

                  <div>
                    <label htmlFor="ord-notes" className="block text-xs font-medium mb-1">
                      Gift Note / Extra Instructions
                    </label>
                    <textarea
                      id="ord-notes"
                      rows={2}
                      maxLength={500}
                      placeholder="Message card text, preferred ribbon colour, or delivery date..."
                      value={orderForm.notes}
                      onChange={(e) => setOrderForm({ ...orderForm, notes: e.target.value })}
                      className={`${inputClass} resize-none`}
                    />
                  </div>

                  <div className="space-y-2 pt-1">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-full bg-[#C98294] hover:bg-[#A95F73] disabled:opacity-60 text-white text-sm font-medium transition-colors shadow-[0_12px_28px_-10px_rgba(201,130,148,0.65)] cursor-pointer"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Placing Order...</span>
                        </>
                      ) : (
                        <>
                          <ShoppingBag className="w-4 h-4" />
                          <span>Place Order</span>
                        </>
                      )}
                    </button>
                    <p className="text-[11px] text-center text-[#45343A]/60 dark:text-[#F7ECEE]/60">
                      Orders are sent directly to Blush &amp; Bloom with your delivery location.
                    </p>
                  </div>
                </form>
              ) : (
                <>
                  <div className="space-y-4">
                    <p className="text-xs font-medium tracking-wide text-[#A95F73] dark:text-[#D99AA9]">
                      {product.categoryName}
                      {product.featured && (
                        <>
                          <span className="mx-2 opacity-50" aria-hidden="true">·</span>
                          <span>Signature Pick</span>
                        </>
                      )}
                    </p>
                    <h2
                      id="product-modal-title"
                      className="font-display text-3xl sm:text-4xl font-semibold leading-tight"
                    >
                      {product.name}
                    </h2>
                    <p className="text-xl font-medium tabular-nums text-[#45343A] dark:text-[#F7ECEE]">
                      {priceText}
                    </p>
                    <div className="h-px w-full bg-[#45343A]/10 dark:bg-[#F7ECEE]/10" />
                    <p className="text-sm leading-relaxed text-[#45343A]/80 dark:text-[#F7ECEE]/80">
                      {product.fullDescription || product.shortDescription}
                    </p>

                    <dl className="space-y-2.5 pt-2 text-xs text-[#45343A]/75 dark:text-[#F7ECEE]/75">
                      {product.stemsInfo && (
                        <div className="flex justify-between gap-4 py-1.5 border-b border-[#45343A]/8 dark:border-[#F7ECEE]/8">
                          <dt className="font-medium text-[#45343A] dark:text-[#F7ECEE]">Details</dt>
                          <dd className="text-right">{product.stemsInfo}</dd>
                        </div>
                      )}
                      <div className="flex justify-between gap-4 py-1.5 border-b border-[#45343A]/8 dark:border-[#F7ECEE]/8">
                        <dt className="font-medium text-[#45343A] dark:text-[#F7ECEE]">Availability</dt>
                        <dd className="text-right">Made to order</dd>
                      </div>
                      <div className="flex justify-between gap-4 py-1.5">
                        <dt className="font-medium text-[#45343A] dark:text-[#F7ECEE]">Care</dt>
                        <dd className="text-right">Keep dry &amp; dust gently</dd>
                      </div>
                    </dl>
                  </div>

                  <div className="space-y-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setOrderMode(true)}
                      className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-full bg-[#C98294] hover:bg-[#A95F73] text-white text-sm font-medium transition-colors shadow-[0_12px_28px_-10px_rgba(201,130,148,0.65)] cursor-pointer"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      <span>Order This Bouquet</span>
                    </button>
                    <a
                      href={quickWhatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-full border border-[#45343A]/15 dark:border-[#F7ECEE]/20 hover:border-[#25D366] hover:text-[#1FB858] text-xs font-medium transition-colors"
                    >
                      <WhatsAppIcon className="w-3.5 h-3.5" />
                      <span>Quick Chat on WhatsApp</span>
                    </a>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
