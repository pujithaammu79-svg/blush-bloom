export type TimestampValue = {
  seconds: number;
  nanoseconds: number;
  toDate?: () => Date;
} | Date | string | null;

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
  createdAt?: TimestampValue;
  updatedAt?: TimestampValue;
}

export interface Product {
  id: string;
  name: string;
  categoryId: string;
  categoryName: string;
  shortDescription: string;
  fullDescription: string;
  price: number;
  priceLabel: string;
  imageUrl: string;
  galleryUrls: string[];
  stemsInfo: string;
  featured: boolean;
  available: boolean;
  sortOrder: number;
  createdAt?: TimestampValue;
  updatedAt?: TimestampValue;
}

export type GalleryAspect = 'portrait' | 'square' | 'landscape';

export interface GalleryItem {
  id: string;
  title: string;
  caption: string;
  categoryName: string;
  imageUrl: string;
  aspectRatio: GalleryAspect;
  sortOrder: number;
  createdAt?: TimestampValue;
  updatedAt?: TimestampValue;
}

export interface Testimonial {
  id: string;
  customerName: string;
  review: string;
  rating: number;
  photoUrl: string;
  occasion: string;
  isSample: boolean;
  sortOrder: number;
  createdAt?: TimestampValue;
  updatedAt?: TimestampValue;
}

export type CustomRequestStatus = 'new' | 'contacted' | 'in_progress' | 'completed' | 'archived';

export interface CustomRequest {
  id: string;
  customerName: string;
  whatsappNumber: string;
  bouquetType: string;
  preferredFlowers: string;
  preferredColours: string;
  quantity: number;
  occasion: string;
  additionalRequirements: string;
  status: CustomRequestStatus;
  createdAt?: TimestampValue;
  updatedAt?: TimestampValue;
}

export type EnquiryStatus = 'new' | 'replied' | 'archived';

export interface Enquiry {
  id: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  status: EnquiryStatus;
  createdAt?: TimestampValue;
  updatedAt?: TimestampValue;
}

export interface StoreSettings {
  whatsappNumber: string;
  instagramUsername: string;
  businessEmail: string;
  businessLocation: string;
  currencySymbol: string;
  heroImages: string[];
  aboutImages: string[];
  instagramImages: string[];
  updatedAt?: TimestampValue;
}

export interface AdminRecord {
  id: string;
  email: string;
  note: string;
  createdAt?: TimestampValue;
}

export interface CustomBouquetFormInput {
  customerName: string;
  whatsappNumber: string;
  bouquetType: string;
  preferredFlowers: string;
  preferredColours: string;
  quantity: number;
  occasion: string;
  additionalRequirements: string;
  deliveryLocation?: string;
  locationMapUrl?: string;
}

export interface EnquiryFormInput {
  name: string;
  email: string;
  phone: string;
  message: string;
}
