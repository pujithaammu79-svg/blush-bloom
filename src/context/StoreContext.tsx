import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  DEFAULT_STORE_SETTINGS,
  STARTER_CATEGORIES,
  STARTER_GALLERY,
  STARTER_PRODUCTS,
  STARTER_TESTIMONIALS,
} from '../lib/defaults';
import {
  fetchCategories,
  fetchGalleryItems,
  fetchProducts,
  fetchStoreSettings,
  fetchTestimonials,
} from '../lib/firestore';
import { Category, GalleryItem, Product, StoreSettings, Testimonial } from '../types';

interface StoreContextValue {
  settings: StoreSettings;
  categories: Category[];
  products: Product[];
  gallery: GalleryItem[];
  testimonials: Testimonial[];
  loading: boolean;
  isUsingStarterFallbacks: boolean;
  refreshStore: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [categories, setCategories] = useState<Category[]>(STARTER_CATEGORIES);
  const [products, setProducts] = useState<Product[]>(STARTER_PRODUCTS);
  const [gallery, setGallery] = useState<GalleryItem[]>(STARTER_GALLERY);
  const [testimonials, setTestimonials] = useState<Testimonial[]>(STARTER_TESTIMONIALS);
  const [loading, setLoading] = useState(true);
  const [isUsingStarterFallbacks, setIsUsingStarterFallbacks] = useState(true);

  const refreshStore = useCallback(async () => {
    setLoading(true);
    try {
      const [fetchedSettings, fetchedCats, fetchedProducts, fetchedGallery, fetchedTestimonials] =
        await Promise.all([
          fetchStoreSettings().catch(() => DEFAULT_STORE_SETTINGS),
          fetchCategories().catch(() => [] as Category[]),
          fetchProducts().catch(() => [] as Product[]),
          fetchGalleryItems().catch(() => [] as GalleryItem[]),
          fetchTestimonials().catch(() => [] as Testimonial[]),
        ]);

      setSettings(fetchedSettings);

      const hasFirestoreData =
        fetchedCats.length > 0 ||
        fetchedProducts.length > 0 ||
        fetchedGallery.length > 0 ||
        fetchedTestimonials.length > 0;

      setIsUsingStarterFallbacks(!hasFirestoreData);
      setCategories(fetchedCats.length > 0 ? fetchedCats : STARTER_CATEGORIES);
      setProducts(fetchedProducts.length > 0 ? fetchedProducts : STARTER_PRODUCTS);
      setGallery(fetchedGallery.length > 0 ? fetchedGallery : STARTER_GALLERY);
      setTestimonials(fetchedTestimonials.length > 0 ? fetchedTestimonials : STARTER_TESTIMONIALS);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshStore();
  }, [refreshStore]);

  return (
    <StoreContext.Provider
      value={{
        settings,
        categories,
        products,
        gallery,
        testimonials,
        loading,
        isUsingStarterFallbacks,
        refreshStore,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used within StoreProvider');
  }
  return ctx;
}
