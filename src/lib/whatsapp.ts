import { CustomBouquetFormInput } from '../types';

export function sanitizeWhatsAppNumber(raw: string): string {
  return raw.replace(/[^\d]/g, '');
}

export function buildWhatsAppUrl(phoneNumber: string, message: string): string {
  const digits = sanitizeWhatsAppNumber(phoneNumber);
  const encoded = encodeURIComponent(message);
  if (!digits) {
    return `https://wa.me/?text=${encoded}`;
  }
  return `https://wa.me/${digits}?text=${encoded}`;
}

export function buildProductWhatsAppMessage(productName: string, priceText?: string): string {
  const base = `Hello Blush & Bloom! I'm interested in ordering "${productName}".`;
  if (priceText && priceText !== 'Price on request') {
    return `${base} Listed price: ${priceText}. Please share more details and availability.`;
  }
  return `${base} Please share more details, pricing, and availability.`;
}

export function buildCustomBouquetMessage(form: CustomBouquetFormInput): string {
  const lines = [
    'Hello Blush & Bloom! I would like to request a custom handmade bouquet:',
    '',
    `Name: ${form.customerName.trim()}`,
    `WhatsApp Number: ${form.whatsappNumber.trim()}`,
    `Bouquet Type: ${form.bouquetType.trim()}`,
    `Preferred Flowers: ${form.preferredFlowers.trim()}`,
    `Preferred Colours: ${form.preferredColours.trim()}`,
    `Quantity: ${form.quantity}`,
    `Occasion: ${form.occasion.trim()}`,
  ];

  if (form.deliveryLocation?.trim()) {
    lines.push(`Delivery Location: ${form.deliveryLocation.trim()}`);
  }
  if (form.locationMapUrl?.trim()) {
    lines.push(`Map Pin: ${form.locationMapUrl.trim()}`);
  }
  if (form.additionalRequirements.trim()) {
    lines.push(`Additional Requirements: ${form.additionalRequirements.trim()}`);
  }

  lines.push('', 'Please let me know availability, estimated price, and next steps. Thank you!');
  return lines.join('\n');
}

export interface ProductOrderMessageInput {
  productName: string;
  categoryName: string;
  priceText: string;
  customerName: string;
  whatsappNumber: string;
  quantity: number;
  occasion: string;
  deliveryLocation: string;
  locationMapUrl?: string;
  notes?: string;
}

export function buildProductOrderMessage(order: ProductOrderMessageInput): string {
  const lines = [
    `Hello Blush & Bloom! I would like to order "${order.productName}":`,
    '',
    `Bouquet: ${order.productName} (${order.categoryName})`,
    `Price: ${order.priceText}`,
    `Quantity: ${order.quantity}`,
    `Customer Name: ${order.customerName.trim()}`,
    `WhatsApp Number: ${order.whatsappNumber.trim()}`,
  ];

  if (order.occasion.trim()) {
    lines.push(`Occasion: ${order.occasion.trim()}`);
  }
  if (order.deliveryLocation.trim()) {
    lines.push(`Delivery Location: ${order.deliveryLocation.trim()}`);
  }
  if (order.locationMapUrl?.trim()) {
    lines.push(`Map Pin: ${order.locationMapUrl.trim()}`);
  }
  if (order.notes?.trim()) {
    lines.push(`Notes: ${order.notes.trim()}`);
  }

  lines.push('', 'Please confirm availability, total price, and delivery time. Thank you!');
  return lines.join('\n');
}

export function buildGeneralWhatsAppMessage(): string {
  return "Hello Blush & Bloom! I'd love to know more about your handcrafted pipe-cleaner flower bouquets.";
}

export function buildAdminReplyMessage(customerName: string, bouquetType?: string): string {
  if (bouquetType) {
    return `Hello ${customerName}! Thank you for reaching out to Blush & Bloom regarding your custom "${bouquetType}" bouquet request. We'd love to discuss the design details with you!`;
  }
  return `Hello ${customerName}! Thank you for contacting Blush & Bloom. How can we help create something beautiful for you?`;
}

/**
 * Triggers a new tab link via synthetic anchor click (avoids window.open restrictions).
 */
export function launchExternalLink(url: string): void {
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

export function formatProductPrice(
  price: number,
  priceLabel: string,
  currencySymbol: string
): string {
  if (price > 0) {
    const symbol = currencySymbol || '₹';
    return `${symbol}${price.toLocaleString('en-IN')}`;
  }
  if (priceLabel && priceLabel.trim().length > 0) {
    return priceLabel.trim();
  }
  return 'Price on request';
}
