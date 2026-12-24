import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import {
  AdminRecord,
  Category,
  CustomBouquetFormInput,
  CustomRequest,
  CustomRequestStatus,
  Enquiry,
  EnquiryFormInput,
  EnquiryStatus,
  GalleryItem,
  Product,
  StoreSettings,
  Testimonial,
} from '../types';
import {
  DEFAULT_STORE_SETTINGS,
  STARTER_CATEGORIES,
  STARTER_GALLERY,
  STARTER_PRODUCTS,
  STARTER_TESTIMONIALS,
} from './defaults';
import { db, handleFirestoreError, OperationType, storage } from './firebase';

function clip(value: string, max: number): string {
  return value.trim().slice(0, max);
}

function cleanUrl(value: string, max = 1000): string {
  const trimmed = value.trim().slice(0, max);
  if (!trimmed) return '';
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/assets/')
  ) {
    return trimmed;
  }
  return '';
}

function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 60);
}

// --- Firebase Storage Upload ---
export function uploadImageFile(
  file: File,
  folder: 'products' | 'gallery' | 'testimonials' | 'storefront',
  onProgress?: (percent: number) => void
): Promise<string> {
  return new Promise((resolve, reject) => {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-64);
    const objectPath = `${folder}/${Date.now()}_${safeName}`;
    const storageRef = ref(storage, objectPath);
    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type || 'image/jpeg',
    });

    task.on(
      'state_changed',
      (snapshot) => {
        if (onProgress && snapshot.totalBytes > 0) {
          onProgress(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
        }
      },
      (error) => {
        reject(error);
      },
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve(url);
        } catch (err) {
          reject(err);
        }
      }
    );
  });
}

// --- Public Read Operations ---
export async function fetchStoreSettings(): Promise<StoreSettings> {
  const path = 'settings/store';
  try {
    const snap = await getDoc(doc(db, 'settings', 'store'));
    if (!snap.exists()) {
      return DEFAULT_STORE_SETTINGS;
    }
    const data = snap.data() as Partial<StoreSettings>;
    return {
      whatsappNumber: data.whatsappNumber || DEFAULT_STORE_SETTINGS.whatsappNumber,
      instagramUsername: data.instagramUsername || DEFAULT_STORE_SETTINGS.instagramUsername,
      businessEmail: data.businessEmail || DEFAULT_STORE_SETTINGS.businessEmail,
      businessLocation: data.businessLocation || DEFAULT_STORE_SETTINGS.businessLocation,
      currencySymbol: data.currencySymbol || DEFAULT_STORE_SETTINGS.currencySymbol,
      heroImages: Array.isArray(data.heroImages)
        ? [data.heroImages[0] || '', data.heroImages[1] || '', data.heroImages[2] || '']
        : ['', '', ''],
      aboutImages: Array.isArray(data.aboutImages)
        ? [data.aboutImages[0] || '', data.aboutImages[1] || '']
        : ['', ''],
      instagramImages: Array.isArray(data.instagramImages)
        ? [0, 1, 2, 3, 4, 5].map((i) => data.instagramImages?.[i] || '')
        : ['', '', '', '', '', ''],
      updatedAt: data.updatedAt || null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchCategories(): Promise<Category[]> {
  const path = 'categories';
  try {
    const q = query(
      collection(db, path),
      where('sortOrder', '>=', 0),
      orderBy('sortOrder', 'asc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Category, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchProducts(): Promise<Product[]> {
  const path = 'products';
  try {
    const q = query(
      collection(db, path),
      where('sortOrder', '>=', 0),
      orderBy('sortOrder', 'asc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchGalleryItems(): Promise<GalleryItem[]> {
  const path = 'gallery';
  try {
    const q = query(
      collection(db, path),
      where('sortOrder', '>=', 0),
      orderBy('sortOrder', 'asc'),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GalleryItem, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchTestimonials(): Promise<Testimonial[]> {
  const path = 'testimonials';
  try {
    const q = query(
      collection(db, path),
      where('sortOrder', '>=', 0),
      orderBy('sortOrder', 'asc'),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Testimonial, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// --- Public Submission Operations (Create-Only) ---
export async function submitCustomRequest(input: CustomBouquetFormInput): Promise<string> {
  const path = 'customRequests';
  const notesParts: string[] = [];
  if (input.deliveryLocation?.trim()) {
    notesParts.push(`Delivery Location: ${input.deliveryLocation.trim()}`);
  }
  if (input.locationMapUrl?.trim()) {
    notesParts.push(`Map Pin: ${input.locationMapUrl.trim()}`);
  }
  if (input.additionalRequirements.trim()) {
    notesParts.push(`Notes: ${input.additionalRequirements.trim()}`);
  }

  const payload = {
    customerName: clip(input.customerName, 100),
    whatsappNumber: clip(input.whatsappNumber, 25),
    bouquetType: clip(input.bouquetType, 80),
    preferredFlowers: clip(input.preferredFlowers, 200),
    preferredColours: clip(input.preferredColours, 200),
    quantity: Math.round(clampNumber(input.quantity, 1, 100)),
    occasion: clip(input.occasion, 120),
    additionalRequirements: clip(notesParts.join('\n'), 1000),
    status: 'new' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const refDoc = await addDoc(collection(db, path), payload);
    return refDoc.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function submitEnquiry(input: EnquiryFormInput): Promise<string> {
  const path = 'enquiries';
  const payload = {
    name: clip(input.name, 100),
    email: clip(input.email, 160),
    phone: clip(input.phone, 30),
    message: clip(input.message, 1500),
    status: 'new' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const refDoc = await addDoc(collection(db, path), payload);
    return refDoc.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// --- Admin Read Operations ---
export async function fetchCustomRequests(): Promise<CustomRequest[]> {
  const path = 'customRequests';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CustomRequest, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchEnquiries(): Promise<Enquiry[]> {
  const path = 'enquiries';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Enquiry, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAdmins(): Promise<AdminRecord[]> {
  const path = 'admins';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AdminRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// --- Admin Write Operations: Settings ---
export async function saveStoreSettings(settings: Omit<StoreSettings, 'updatedAt'>): Promise<void> {
  const path = 'settings/store';
  const payload = {
    whatsappNumber: clip(settings.whatsappNumber, 25),
    instagramUsername: clip(settings.instagramUsername.replace(/^@/, ''), 60),
    businessEmail: clip(settings.businessEmail, 160),
    businessLocation: clip(settings.businessLocation, 160),
    currencySymbol: clip(settings.currencySymbol || '₹', 8),
    heroImages: [0, 1, 2].map((i) => cleanUrl(settings.heroImages[i] || '')),
    aboutImages: [0, 1].map((i) => cleanUrl(settings.aboutImages[i] || '')),
    instagramImages: [0, 1, 2, 3, 4, 5].map((i) => cleanUrl(settings.instagramImages[i] || '')),
    updatedAt: serverTimestamp(),
  };

  try {
    const snap = await getDoc(doc(db, 'settings', 'store'));
    if (snap.exists()) {
      await updateDoc(doc(db, 'settings', 'store'), payload);
    } else {
      await setDoc(doc(db, 'settings', 'store'), payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- Admin Write Operations: Categories ---
export interface CategoryPayload {
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
}

export async function createCategory(input: CategoryPayload, customId?: string): Promise<string> {
  const slug = slugify(input.slug || input.name) || `category-${Date.now()}`;
  const docId = (customId && /^[a-zA-Z0-9_-]+$/.test(customId) ? customId : slug).slice(0, 128);
  const path = `categories/${docId}`;
  const payload = {
    name: clip(input.name, 60),
    slug,
    description: clip(input.description, 240),
    sortOrder: clampNumber(Math.round(input.sortOrder), 0, 10000),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'categories', docId), payload);
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCategory(id: string, input: CategoryPayload): Promise<void> {
  const path = `categories/${id}`;
  const payload = {
    name: clip(input.name, 60),
    slug: slugify(input.slug || input.name) || id,
    description: clip(input.description, 240),
    sortOrder: clampNumber(Math.round(input.sortOrder), 0, 10000),
    updatedAt: serverTimestamp(),
  };
  try {
    await updateDoc(doc(db, 'categories', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeCategory(id: string): Promise<void> {
  const path = `categories/${id}`;
  try {
    await deleteDoc(doc(db, 'categories', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function ensureCategoryExists(
  category: Pick<Category, 'id' | 'name' | 'slug' | 'description' | 'sortOrder'>
): Promise<void> {
  const path = `categories/${category.id}`;
  try {
    const snap = await getDoc(doc(db, 'categories', category.id));
    if (!snap.exists()) {
      await setDoc(doc(db, 'categories', category.id), {
        name: clip(category.name, 60),
        slug: slugify(category.slug || category.name) || category.id,
        description: clip(category.description || '', 240),
        sortOrder: clampNumber(Math.round(category.sortOrder), 0, 10000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- Admin Write Operations: Products ---
export interface ProductPayload {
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
}

export async function createProduct(input: ProductPayload): Promise<string> {
  const path = 'products';
  const payload = {
    name: clip(input.name, 100),
    categoryId: clip(input.categoryId, 128),
    categoryName: clip(input.categoryName, 60),
    shortDescription: clip(input.shortDescription, 220),
    fullDescription: clip(input.fullDescription, 2000),
    price: clampNumber(Number(input.price) || 0, 0, 1000000),
    priceLabel: clip(input.priceLabel, 40),
    imageUrl: cleanUrl(input.imageUrl),
    galleryUrls: input.galleryUrls.slice(0, 5).map((u) => cleanUrl(u)).filter(Boolean),
    stemsInfo: clip(input.stemsInfo, 120),
    featured: Boolean(input.featured),
    available: Boolean(input.available),
    sortOrder: clampNumber(Math.round(input.sortOrder), 0, 10000),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    const refDoc = await addDoc(collection(db, path), payload);
    return refDoc.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProduct(id: string, input: ProductPayload): Promise<void> {
  const path = `products/${id}`;
  const payload = {
    name: clip(input.name, 100),
    categoryId: clip(input.categoryId, 128),
    categoryName: clip(input.categoryName, 60),
    shortDescription: clip(input.shortDescription, 220),
    fullDescription: clip(input.fullDescription, 2000),
    price: clampNumber(Number(input.price) || 0, 0, 1000000),
    priceLabel: clip(input.priceLabel, 40),
    imageUrl: cleanUrl(input.imageUrl),
    galleryUrls: input.galleryUrls.slice(0, 5).map((u) => cleanUrl(u)).filter(Boolean),
    stemsInfo: clip(input.stemsInfo, 120),
    featured: Boolean(input.featured),
    available: Boolean(input.available),
    sortOrder: clampNumber(Math.round(input.sortOrder), 0, 10000),
    updatedAt: serverTimestamp(),
  };
  try {
    await updateDoc(doc(db, 'products', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeProduct(id: string): Promise<void> {
  const path = `products/${id}`;
  try {
    await deleteDoc(doc(db, 'products', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Admin Write Operations: Gallery ---
export interface GalleryPayload {
  title: string;
  caption: string;
  categoryName: string;
  imageUrl: string;
  aspectRatio: 'portrait' | 'square' | 'landscape';
  sortOrder: number;
}

export async function createGalleryItem(input: GalleryPayload): Promise<string> {
  const path = 'gallery';
  const payload = {
    title: clip(input.title, 100),
    caption: clip(input.caption, 260),
    categoryName: clip(input.categoryName, 60),
    imageUrl: cleanUrl(input.imageUrl),
    aspectRatio: input.aspectRatio,
    sortOrder: clampNumber(Math.round(input.sortOrder), 0, 10000),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    const refDoc = await addDoc(collection(db, path), payload);
    return refDoc.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateGalleryItem(id: string, input: GalleryPayload): Promise<void> {
  const path = `gallery/${id}`;
  const payload = {
    title: clip(input.title, 100),
    caption: clip(input.caption, 260),
    categoryName: clip(input.categoryName, 60),
    imageUrl: cleanUrl(input.imageUrl),
    aspectRatio: input.aspectRatio,
    sortOrder: clampNumber(Math.round(input.sortOrder), 0, 10000),
    updatedAt: serverTimestamp(),
  };
  try {
    await updateDoc(doc(db, 'gallery', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeGalleryItem(id: string): Promise<void> {
  const path = `gallery/${id}`;
  try {
    await deleteDoc(doc(db, 'gallery', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Admin Write Operations: Testimonials ---
export interface TestimonialPayload {
  customerName: string;
  review: string;
  rating: number;
  photoUrl: string;
  occasion: string;
  isSample: boolean;
  sortOrder: number;
}

export async function createTestimonial(input: TestimonialPayload): Promise<string> {
  const path = 'testimonials';
  const payload = {
    customerName: clip(input.customerName, 80),
    review: clip(input.review, 800),
    rating: clampNumber(Math.round(input.rating), 1, 5),
    photoUrl: cleanUrl(input.photoUrl),
    occasion: clip(input.occasion, 80),
    isSample: Boolean(input.isSample),
    sortOrder: clampNumber(Math.round(input.sortOrder), 0, 10000),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    const refDoc = await addDoc(collection(db, path), payload);
    return refDoc.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTestimonial(id: string, input: TestimonialPayload): Promise<void> {
  const path = `testimonials/${id}`;
  const payload = {
    customerName: clip(input.customerName, 80),
    review: clip(input.review, 800),
    rating: clampNumber(Math.round(input.rating), 1, 5),
    photoUrl: cleanUrl(input.photoUrl),
    occasion: clip(input.occasion, 80),
    isSample: Boolean(input.isSample),
    sortOrder: clampNumber(Math.round(input.sortOrder), 0, 10000),
    updatedAt: serverTimestamp(),
  };
  try {
    await updateDoc(doc(db, 'testimonials', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeTestimonial(id: string): Promise<void> {
  const path = `testimonials/${id}`;
  try {
    await deleteDoc(doc(db, 'testimonials', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Admin Write Operations: Custom Requests & Enquiries ---
export async function updateCustomRequestStatus(
  id: string,
  status: CustomRequestStatus
): Promise<void> {
  const path = `customRequests/${id}`;
  try {
    await updateDoc(doc(db, 'customRequests', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeCustomRequest(id: string): Promise<void> {
  const path = `customRequests/${id}`;
  try {
    await deleteDoc(doc(db, 'customRequests', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateEnquiryStatus(id: string, status: EnquiryStatus): Promise<void> {
  const path = `enquiries/${id}`;
  try {
    await updateDoc(doc(db, 'enquiries', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeEnquiry(id: string): Promise<void> {
  const path = `enquiries/${id}`;
  try {
    await deleteDoc(doc(db, 'enquiries', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Super Admin Operations: Admins Registry ---
export async function addAdminRecord(uid: string, email: string, note: string): Promise<void> {
  const cleanUid = clip(uid, 128);
  const path = `admins/${cleanUid}`;
  try {
    await setDoc(doc(db, 'admins', cleanUid), {
      email: clip(email, 160),
      note: clip(note, 200),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAdminRecord(uid: string): Promise<void> {
  const path = `admins/${uid}`;
  try {
    await deleteDoc(doc(db, 'admins', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Explicit Admin Seeding Action (never called automatically on mount) ---
export async function seedStarterStorefront(): Promise<{
  categories: number;
  products: number;
  gallery: number;
  testimonials: number;
}> {
  const now = serverTimestamp();

  try {
    // 1. Ensure categories exist first so products pass rules exists() gate
    const catBatch = writeBatch(db);
    for (const cat of STARTER_CATEGORIES) {
      catBatch.set(doc(db, 'categories', cat.id), {
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        sortOrder: cat.sortOrder,
        createdAt: now,
        updatedAt: now,
      });
    }
    await catBatch.commit();

    // 2. Seed products, gallery slots, clearly marked testimonial placeholders, and default settings
    const contentBatch = writeBatch(db);
    for (const product of STARTER_PRODUCTS) {
      contentBatch.set(doc(db, 'products', product.id), {
        name: product.name,
        categoryId: product.categoryId,
        categoryName: product.categoryName,
        shortDescription: product.shortDescription,
        fullDescription: product.fullDescription,
        price: product.price,
        priceLabel: product.priceLabel,
        imageUrl: product.imageUrl,
        galleryUrls: product.galleryUrls,
        stemsInfo: product.stemsInfo,
        featured: product.featured,
        available: product.available,
        sortOrder: product.sortOrder,
        createdAt: now,
        updatedAt: now,
      });
    }
    for (const item of STARTER_GALLERY) {
      contentBatch.set(doc(db, 'gallery', item.id), {
        title: item.title,
        caption: item.caption,
        categoryName: item.categoryName,
        imageUrl: item.imageUrl,
        aspectRatio: item.aspectRatio,
        sortOrder: item.sortOrder,
        createdAt: now,
        updatedAt: now,
      });
    }
    for (const t of STARTER_TESTIMONIALS) {
      contentBatch.set(doc(db, 'testimonials', t.id), {
        customerName: t.customerName,
        review: t.review,
        rating: t.rating,
        photoUrl: t.photoUrl,
        occasion: t.occasion,
        isSample: t.isSample,
        sortOrder: t.sortOrder,
        createdAt: now,
        updatedAt: now,
      });
    }
    contentBatch.set(doc(db, 'settings', 'store'), {
      ...DEFAULT_STORE_SETTINGS,
      updatedAt: now,
    });
    await contentBatch.commit();

    return {
      categories: STARTER_CATEGORIES.length,
      products: STARTER_PRODUCTS.length,
      gallery: STARTER_GALLERY.length,
      testimonials: STARTER_TESTIMONIALS.length,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seedStarterStorefront');
  }
}
