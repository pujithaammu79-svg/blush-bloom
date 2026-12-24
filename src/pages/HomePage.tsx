import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Flower2,
  Gift,
  Heart,
  Instagram,
  Loader2,
  Mail,
  MapPin,
  Palette,
  ShoppingBag,
} from 'lucide-react';
import { BotanicalSprig, EditorialPhotoFrame } from '../components/BotanicalVisuals';
import { CustomBouquetForm } from '../components/CustomBouquetForm';
import { Footer } from '../components/Footer';
import { HeroBouquetCarousel } from '../components/HeroBouquetCarousel';
import { Navbar } from '../components/Navbar';
import { ProductDetailModal } from '../components/ProductDetailModal';
import { TestimonialsCarousel } from '../components/TestimonialsCarousel';
import { WhatsAppFloatingButton, WhatsAppIcon } from '../components/WhatsAppFloatingButton';
import { useStore } from '../context/StoreContext';
import { ABOUT_SLOT_LABELS, HERO_SLOT_LABELS } from '../lib/defaults';
import { submitEnquiry } from '../lib/firestore';
import {
  buildGeneralWhatsAppMessage,
  buildWhatsAppUrl,
  formatProductPrice,
} from '../lib/whatsapp';
import { EnquiryFormInput, Product } from '../types';

const WHY_FEATURES = [
  {
    icon: Heart,
    title: 'Handmade With Love',
    description: 'Every flower is carefully handcrafted with attention to detail.',
  },
  {
    icon: Flower2,
    title: 'Forever Flowers',
    description: 'Beautiful handmade flowers that can be treasured for a long time.',
  },
  {
    icon: Palette,
    title: 'Personalized Gifts',
    description: 'Create bouquets according to your preferred colours, flowers, and style.',
  },
  {
    icon: Gift,
    title: 'Perfect For Every Occasion',
    description: 'Make birthdays, anniversaries, celebrations, and surprises more memorable.',
  },
];

const ORDER_STEPS = [
  {
    step: '01',
    title: 'Explore',
    description: 'Browse our beautiful handmade bouquet collection.',
  },
  {
    step: '02',
    title: 'Customize',
    description: 'Choose your favourite bouquet or request a personalized design.',
  },
  {
    step: '03',
    title: 'Order',
    description: 'Connect with us on WhatsApp and confirm your order.',
  },
];

export function HomePage() {
  const { settings, categories, products, testimonials } = useStore();

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [orderModalOpen, setOrderModalOpen] = useState(false);

  const openDetails = (product: Product) => {
    setOrderModalOpen(false);
    setSelectedProduct(product);
  };

  const openOrder = (product: Product) => {
    setOrderModalOpen(true);
    setSelectedProduct(product);
  };
  const collectionTrackRef = useRef<HTMLDivElement>(null);
  const anniversaryTrackRef = useRef<HTMLDivElement>(null);
  const specialTrackRef = useRef<HTMLDivElement>(null);

  const isBirthdayProduct = (p: Product) =>
    p.categoryId === 'birthday-bouquets' ||
    p.categoryName.toLowerCase().includes('birthday') ||
    p.stemsInfo.toLowerCase().includes('birthday');

  const isAnniversaryProduct = (p: Product) =>
    p.categoryId === 'anniversary-bouquets' ||
    p.categoryName.toLowerCase().includes('anniversary');

  const isSpecialProduct = (p: Product) =>
    p.categoryId === 'special-bouquets' ||
    p.categoryName.toLowerCase().includes('special');

  const anniversaryProducts = useMemo(
    () => products.filter(isAnniversaryProduct),
    [products]
  );

  const specialProducts = useMemo(
    () => products.filter(isSpecialProduct),
    [products]
  );

  const extraCategoryRows = useMemo(() => {
    return categories
      .filter(
        (cat) =>
          cat.id !== 'birthday-bouquets' &&
          !cat.name.toLowerCase().includes('birthday') &&
          cat.id !== 'anniversary-bouquets' &&
          !cat.name.toLowerCase().includes('anniversary') &&
          cat.id !== 'special-bouquets' &&
          !cat.name.toLowerCase().includes('special')
      )
      .map((cat) => ({
        category: cat,
        items: products.filter(
          (p) => p.categoryId === cat.id || p.categoryName === cat.name
        ),
      }))
      .filter((row) => row.items.length > 0);
  }, [categories, products]);

  const heroSlides = useMemo(() => {
    const birthdayWithPhotos = products.filter(
      (p) => p.imageUrl && p.imageUrl.trim().length > 0 && isBirthdayProduct(p)
    );
    if (birthdayWithPhotos.length > 0) {
      return birthdayWithPhotos.map((p) => ({
        src: p.imageUrl,
        title: p.name,
        subtitle: `Birthday Sample · ${p.categoryName}`,
        product: p,
      }));
    }
    const fallbackWithPhotos = products.filter(
      (p) =>
        p.imageUrl &&
        p.imageUrl.trim().length > 0 &&
        !isAnniversaryProduct(p) &&
        !isSpecialProduct(p)
    );
    if (fallbackWithPhotos.length > 0) {
      return fallbackWithPhotos.map((p) => ({
        src: p.imageUrl,
        title: p.name,
        subtitle: `Birthday Sample · ${p.categoryName}`,
        product: p,
      }));
    }
    const anyWithPhotos = products.filter((p) => p.imageUrl && p.imageUrl.trim().length > 0);
    if (anyWithPhotos.length > 0) {
      return anyWithPhotos.map((p) => ({
        src: p.imageUrl,
        title: p.name,
        subtitle: p.categoryName,
        product: p,
      }));
    }
    return [0, 1, 2].map((i) => ({
      src: settings.heroImages[i] || '',
      title: HERO_SLOT_LABELS[i],
      subtitle: 'Handcrafted Bouquet',
      product: null as Product | null,
    }));
  }, [products, settings.heroImages]);

  const scrollTrackBy = (ref: React.RefObject<HTMLDivElement | null>, direction: -1 | 1) => {
    const el = ref.current;
    if (!el) return;
    const distance = Math.max(300, Math.round(el.clientWidth * 0.78));
    el.scrollBy({ left: direction * distance, behavior: 'smooth' });
  };

  // Contact enquiry state
  const [enquiry, setEnquiry] = useState<EnquiryFormInput>({
    name: '',
    email: '',
    phone: '',
    message: '',
  });
  const [enquiryErrors, setEnquiryErrors] = useState<Partial<EnquiryFormInput>>({});
  const [enquirySubmitting, setEnquirySubmitting] = useState(false);
  const [enquirySent, setEnquirySent] = useState(false);
  const [enquiryFailed, setEnquiryFailed] = useState<string | null>(null);

  const filteredProducts = useMemo(() => {
    if (selectedCategory === 'all') return products;
    return products.filter(
      (p) => p.categoryId === selectedCategory || p.categoryName === selectedCategory
    );
  }, [products, selectedCategory]);

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const whatsappGeneralUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    buildGeneralWhatsAppMessage()
  );
  const instagramHandle = settings.instagramUsername.replace(/^@/, '').trim();
  const instagramUrl = instagramHandle
    ? `https://instagram.com/${instagramHandle}`
    : 'https://instagram.com';

  const handleEnquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnquiryFailed(null);
    const nextErrors: Partial<EnquiryFormInput> = {};

    if (enquiry.name.trim().length < 2) {
      nextErrors.name = 'Please enter your name.';
    }
    if (
      enquiry.email.trim().length > 0 &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(enquiry.email.trim())
    ) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (enquiry.message.trim().length < 5) {
      nextErrors.message = 'Please write a short message (at least 5 characters).';
    }

    setEnquiryErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setEnquirySubmitting(true);
    try {
      await submitEnquiry(enquiry);
      setEnquirySent(true);
      setEnquiry({ name: '', email: '', phone: '', message: '' });
    } catch {
      setEnquiryFailed(
        'Could not send your message right now. Please reach out directly on WhatsApp.'
      );
    } finally {
      setEnquirySubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF8F3] dark:bg-[#1B1317] text-[#45343A] dark:text-[#F7ECEE]">
      <Navbar />

      <main>
        {/* 2. HERO SECTION */}
        <section
          id="home"
          className="relative overflow-hidden bg-gradient-to-b from-[#F8DDE3]/55 via-[#FFF2F5]/70 to-[#FFF8F3] dark:from-[#2C1E25] dark:via-[#22171D] dark:to-[#1B1317] pt-12 pb-20 sm:pt-16 sm:pb-28 px-5 sm:px-8"
        >
          {/* Subtle floating floral accents */}
          <BotanicalSprig className="pointer-events-none absolute -top-6 -left-10 w-52 h-52 text-[#C98294]/22 dark:text-[#D99AA9]/15 animate-soft-float" />
          <BotanicalSprig className="pointer-events-none absolute bottom-4 right-2 w-48 h-48 text-[#A8B5A0]/28 dark:text-[#B5C2AD]/15 rotate-180 animate-soft-float-delayed" />

          <div className="relative z-10 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            {/* Editorial Copy */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-5 space-y-6 text-center lg:text-left"
            >
              <p className="text-xs font-medium tracking-[0.14em] text-[#A95F73] dark:text-[#D99AA9]">
                Flowers That Last, Memories That Bloom
              </p>

              <h1 className="font-display text-[clamp(2.85rem,5.2vw,4.65rem)] font-semibold leading-[1.03] tracking-tight text-[#45343A] dark:text-[#F7ECEE]">
                Little Flowers, Endless Feelings.
              </h1>

              <p className="text-base sm:text-lg leading-relaxed text-[#45343A]/78 dark:text-[#F7ECEE]/78 max-w-md mx-auto lg:mx-0">
                Handcrafted pipe-cleaner bouquets made with love, designed to make every moment
                unforgettable.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={() => scrollTo('collection')}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#C98294] hover:bg-[#A95F73] text-white text-sm font-medium whitespace-nowrap shrink-0 shadow-[0_14px_30px_-12px_rgba(201,130,148,0.75)] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
                >
                  <span>Explore Collection</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollTo('custom-bouquets')}
                  className="w-full sm:w-auto inline-flex items-center justify-center px-7 py-3.5 rounded-full border border-[#45343A]/20 dark:border-[#F7ECEE]/25 bg-white/60 dark:bg-[#261C21]/70 hover:border-[#C98294] text-[#45343A] dark:text-[#F7ECEE] text-sm font-medium whitespace-nowrap shrink-0 transition-all duration-200 cursor-pointer"
                >
                  Create Your Bouquet
                </button>
              </div>
            </motion.div>

            {/* Editorial Horizontal Scroll-Right Bouquet Showcase */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-7 min-w-0"
            >
              <HeroBouquetCarousel
                slides={heroSlides.map((s) => ({
                  src: s.src,
                  title: s.title,
                  subtitle: s.subtitle,
                }))}
                whatsappNumber={settings.whatsappNumber}
                onSelectSlide={(idx) => {
                  const target = heroSlides[idx]?.product;
                  if (target) openDetails(target);
                }}
                onOrderSlide={(idx) => {
                  const target = heroSlides[idx]?.product;
                  if (target) openOrder(target);
                }}
              />
            </motion.div>
          </div>
        </section>

        {/* 3. OUR COLLECTION */}
        <section
          id="collection"
          className="py-20 sm:py-28 px-5 sm:px-8 max-w-7xl mx-auto scroll-mt-20"
        >
          <div className="max-w-2xl mx-auto text-center space-y-3 mb-10">
            <p className="text-xs font-medium tracking-wide text-[#A95F73] dark:text-[#D99AA9]">
              Our Collection
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-semibold text-[#45343A] dark:text-[#F7ECEE]">
              Made to Make You Bloom.
            </h2>
            <p className="text-sm sm:text-base text-[#45343A]/72 dark:text-[#F7ECEE]/72">
              Explore our handcrafted collection of everlasting flowers.
            </p>
          </div>

          {/* Interactive Category Filter Bar */}
          <div
            className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto pb-4 mb-10 -mx-5 px-5 sm:mx-0 sm:px-0"
            role="tablist"
            aria-label="Filter bouquets by category"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'all'}
              onClick={() => setSelectedCategory('all')}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-[#45343A] dark:bg-[#F8DDE3] text-white dark:text-[#1B1317]'
                  : 'bg-[#F8DDE3]/45 dark:bg-[#2A1F24] text-[#45343A]/80 dark:text-[#F7ECEE]/80 hover:bg-[#F8DDE3]/80 dark:hover:bg-[#382930]'
              }`}
            >
              All Bouquets
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={selectedCategory === cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-[#45343A] dark:bg-[#F8DDE3] text-white dark:text-[#1B1317]'
                    : 'bg-[#F8DDE3]/45 dark:bg-[#2A1F24] text-[#45343A]/80 dark:text-[#F7ECEE]/80 hover:bg-[#F8DDE3]/80 dark:hover:bg-[#382930]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Product Grid */}
          {filteredProducts.length === 0 ? (
            <div className="rounded-3xl bg-white dark:bg-[#261C21] p-12 text-center space-y-4">
              <p className="font-display text-2xl text-[#45343A] dark:text-[#F7ECEE]">
                No bouquets listed in this category yet.
              </p>
              <p className="text-sm text-[#45343A]/70 dark:text-[#F7ECEE]/70">
                Add new bouquets here anytime via the Admin Dashboard, or request a bespoke design.
              </p>
              <button
                type="button"
                onClick={() => scrollTo('custom-bouquets')}
                className="inline-flex items-center justify-center px-6 py-2.5 rounded-full bg-[#C98294] hover:bg-[#A95F73] text-white text-sm font-medium transition-colors cursor-pointer"
              >
                Request Custom Bouquet
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <p className="text-xs text-[#45343A]/65 dark:text-[#F7ECEE]/65">
                  Scroll right to explore more bouquet models
                  <span className="mx-2 opacity-50" aria-hidden="true">·</span>
                  <span className="tabular-nums">{filteredProducts.length} styles</span>
                </p>
                {filteredProducts.length > 1 && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => scrollTrackBy(collectionTrackRef, -1)}
                      aria-label="Scroll collection left"
                      className="w-9 h-9 rounded-full border border-[#45343A]/15 dark:border-[#F7ECEE]/20 bg-white dark:bg-[#261C21] flex items-center justify-center hover:border-[#C98294] hover:text-[#A95F73] transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollTrackBy(collectionTrackRef, 1)}
                      aria-label="Scroll collection right"
                      className="w-9 h-9 rounded-full border border-[#45343A]/15 dark:border-[#F7ECEE]/20 bg-white dark:bg-[#261C21] flex items-center justify-center hover:border-[#C98294] hover:text-[#A95F73] transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              <div
                ref={collectionTrackRef}
                className="flex gap-6 lg:gap-7 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-4 -mx-5 px-5 sm:mx-0 sm:px-0 [scrollbar-width:thin]"
              >
                {filteredProducts.map((product, idx) => {
                  const priceText = formatProductPrice(
                    product.price,
                    product.priceLabel,
                    settings.currencySymbol
                  );

                  return (
                    <motion.article
                      key={product.id}
                      initial={{ opacity: 0, y: 18 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.12 }}
                      transition={{ duration: 0.42, delay: Math.min(idx * 0.04, 0.2) }}
                      className="group snap-start shrink-0 w-[85%] sm:w-[48%] lg:w-[31.5%] flex flex-col rounded-3xl bg-white dark:bg-[#261C21] overflow-hidden shadow-[0_12px_36px_-22px_rgba(69,52,58,0.2)] hover:-translate-y-1 hover:shadow-[0_22px_48px_-24px_rgba(69,52,58,0.26)] transition-all duration-300"
                    >
                    <button
                      type="button"
                      onClick={() => openDetails(product)}
                      className="block w-full p-3 pb-0 text-left cursor-pointer"
                      aria-label={`View details for ${product.name}`}
                    >
                      <EditorialPhotoFrame
                        src={product.imageUrl}
                        alt={product.name}
                        label={product.name}
                        sublabel="Upload product photo in /admin"
                        variant={idx % 3 === 0 ? 'blush' : idx % 3 === 1 ? 'cream' : 'sage'}
                        className="aspect-[4/5] w-full rounded-2xl"
                        imgClassName="group-hover:scale-105"
                      />
                    </button>

                    <div className="flex flex-col flex-1 p-6 gap-4">
                      <div className="space-y-1.5">
                        <p className="text-xs text-[#A95F73] dark:text-[#D99AA9]">
                          {product.categoryName}
                          {!product.available && (
                            <>
                              <span className="mx-1.5 opacity-50" aria-hidden="true">·</span>
                              <span>Unavailable</span>
                            </>
                          )}
                        </p>
                        <div className="flex items-baseline justify-between gap-3">
                          <h3 className="font-display text-2xl font-semibold text-[#45343A] dark:text-[#F7ECEE] leading-snug">
                            {product.name}
                          </h3>
                        </div>
                        <p className="text-sm font-medium tabular-nums text-[#45343A]/90 dark:text-[#F7ECEE]/90">
                          {priceText}
                        </p>
                        <p className="text-sm text-[#45343A]/70 dark:text-[#F7ECEE]/70 leading-relaxed line-clamp-2 pt-1">
                          {product.shortDescription}
                        </p>
                      </div>

                      <div className="mt-auto pt-3 flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => openDetails(product)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full border border-[#45343A]/15 dark:border-[#F7ECEE]/18 text-xs font-medium text-[#45343A] dark:text-[#F7ECEE] hover:border-[#C98294] hover:text-[#A95F73] dark:hover:text-[#F8DDE3] whitespace-nowrap transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View Details</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openOrder(product)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-[#C98294] hover:bg-[#A95F73] text-white text-xs font-medium whitespace-nowrap transition-colors cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>Order Now</span>
                        </button>
                      </div>
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* ANNIVERSARY BOUQUETS — RIGHT-SCROLLING SHOWCASE */}
        {anniversaryProducts.length > 0 && (
          <section
            id="anniversary-bouquets"
            className="py-20 sm:py-24 px-5 sm:px-8 max-w-7xl mx-auto border-t border-[#45343A]/8 dark:border-[#F7ECEE]/8 scroll-mt-20"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10">
              <div className="space-y-2.5 max-w-xl">
                <p className="text-xs font-medium tracking-wide text-[#A95F73] dark:text-[#D99AA9]">
                  Anniversary Collection
                </p>
                <h2 className="font-display text-3xl sm:text-5xl font-semibold text-[#45343A] dark:text-[#F7ECEE]">
                  Anniversary Bouquet Samples.
                </h2>
                <p className="text-sm sm:text-base text-[#45343A]/72 dark:text-[#F7ECEE]/72">
                  Scroll right to explore our keepsake anniversary bouquet designs crafted to last forever.
                </p>
              </div>
              {anniversaryProducts.length > 1 && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => scrollTrackBy(anniversaryTrackRef, -1)}
                    aria-label="Scroll anniversary bouquets left"
                    className="w-10 h-10 rounded-full border border-[#45343A]/15 dark:border-[#F7ECEE]/20 bg-white dark:bg-[#261C21] flex items-center justify-center hover:border-[#C98294] hover:text-[#A95F73] transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollTrackBy(anniversaryTrackRef, 1)}
                    aria-label="Scroll anniversary bouquets right"
                    className="w-10 h-10 rounded-full border border-[#45343A]/15 dark:border-[#F7ECEE]/20 bg-white dark:bg-[#261C21] flex items-center justify-center hover:border-[#C98294] hover:text-[#A95F73] transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            <div
              ref={anniversaryTrackRef}
              className="flex gap-6 lg:gap-7 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-4 -mx-5 px-5 sm:mx-0 sm:px-0 [scrollbar-width:thin]"
              aria-label="Anniversary bouquet samples — scroll right to view more"
            >
              {anniversaryProducts.map((product, idx) => {
                const priceText = formatProductPrice(
                  product.price,
                  product.priceLabel,
                  settings.currencySymbol
                );

                return (
                  <motion.article
                    key={`anniv-${product.id}`}
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.12 }}
                    transition={{ duration: 0.42, delay: Math.min(idx * 0.05, 0.2) }}
                    className="group snap-start shrink-0 w-[85%] sm:w-[48%] lg:w-[31.5%] flex flex-col rounded-3xl bg-white dark:bg-[#261C21] overflow-hidden shadow-[0_12px_36px_-22px_rgba(69,52,58,0.2)] hover:-translate-y-1 hover:shadow-[0_22px_48px_-24px_rgba(69,52,58,0.26)] transition-all duration-300"
                  >
                    <button
                      type="button"
                      onClick={() => openDetails(product)}
                      className="block w-full p-3 pb-0 text-left cursor-pointer"
                      aria-label={`View details for ${product.name}`}
                    >
                      <EditorialPhotoFrame
                        src={product.imageUrl}
                        alt={product.name}
                        label={product.name}
                        sublabel="Anniversary sample"
                        variant={idx % 3 === 0 ? 'cream' : idx % 3 === 1 ? 'blush' : 'sage'}
                        className="aspect-[4/5] w-full rounded-2xl"
                        imgClassName="group-hover:scale-105"
                      />
                    </button>

                    <div className="flex flex-col flex-1 p-6 gap-4">
                      <div className="space-y-1.5">
                        <p className="text-xs text-[#A95F73] dark:text-[#D99AA9]">
                          Anniversary Bouquet
                        </p>
                        <h3 className="font-display text-2xl font-semibold text-[#45343A] dark:text-[#F7ECEE] leading-snug">
                          {product.name}
                        </h3>
                        <p className="text-sm font-medium tabular-nums text-[#45343A]/90 dark:text-[#F7ECEE]/90">
                          {priceText}
                        </p>
                        <p className="text-sm text-[#45343A]/70 dark:text-[#F7ECEE]/70 leading-relaxed line-clamp-2 pt-1">
                          {product.shortDescription}
                        </p>
                      </div>

                      <div className="mt-auto pt-3 flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => openDetails(product)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full border border-[#45343A]/15 dark:border-[#F7ECEE]/18 text-xs font-medium text-[#45343A] dark:text-[#F7ECEE] hover:border-[#C98294] hover:text-[#A95F73] dark:hover:text-[#F8DDE3] whitespace-nowrap transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View Details</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openOrder(product)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-[#C98294] hover:bg-[#A95F73] text-white text-xs font-medium whitespace-nowrap transition-colors cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>Order Now</span>
                        </button>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          </section>
        )}

        {/* SPECIAL BOUQUETS — RIGHT-SCROLLING SHOWCASE */}
        {specialProducts.length > 0 && (
          <section
            id="special-bouquets"
            className="py-20 sm:py-24 px-5 sm:px-8 max-w-7xl mx-auto border-t border-[#45343A]/8 dark:border-[#F7ECEE]/8 scroll-mt-20"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10">
              <div className="space-y-2.5 max-w-xl">
                <p className="text-xs font-medium tracking-wide text-[#A95F73] dark:text-[#D99AA9]">
                  Special Collection
                </p>
                <h2 className="font-display text-3xl sm:text-5xl font-semibold text-[#45343A] dark:text-[#F7ECEE]">
                  Special Bouquet Samples.
                </h2>
                <p className="text-sm sm:text-base text-[#45343A]/72 dark:text-[#F7ECEE]/72">
                  Scroll right to explore our curated special bouquet creations crafted with signature finishing.
                </p>
              </div>
              {specialProducts.length > 1 && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => scrollTrackBy(specialTrackRef, -1)}
                    aria-label="Scroll special bouquets left"
                    className="w-10 h-10 rounded-full border border-[#45343A]/15 dark:border-[#F7ECEE]/20 bg-white dark:bg-[#261C21] flex items-center justify-center hover:border-[#C98294] hover:text-[#A95F73] transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollTrackBy(specialTrackRef, 1)}
                    aria-label="Scroll special bouquets right"
                    className="w-10 h-10 rounded-full border border-[#45343A]/15 dark:border-[#F7ECEE]/20 bg-white dark:bg-[#261C21] flex items-center justify-center hover:border-[#C98294] hover:text-[#A95F73] transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            <div
              ref={specialTrackRef}
              className="flex gap-6 lg:gap-7 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-4 -mx-5 px-5 sm:mx-0 sm:px-0 [scrollbar-width:thin]"
              aria-label="Special bouquet samples — scroll right to view more"
            >
              {specialProducts.map((product, idx) => {
                const priceText = formatProductPrice(
                  product.price,
                  product.priceLabel,
                  settings.currencySymbol
                );

                return (
                  <motion.article
                    key={`spl-${product.id}`}
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.12 }}
                    transition={{ duration: 0.42, delay: Math.min(idx * 0.05, 0.2) }}
                    className="group snap-start shrink-0 w-[85%] sm:w-[48%] lg:w-[31.5%] flex flex-col rounded-3xl bg-white dark:bg-[#261C21] overflow-hidden shadow-[0_12px_36px_-22px_rgba(69,52,58,0.2)] hover:-translate-y-1 hover:shadow-[0_22px_48px_-24px_rgba(69,52,58,0.26)] transition-all duration-300"
                  >
                    <button
                      type="button"
                      onClick={() => openDetails(product)}
                      className="block w-full p-3 pb-0 text-left cursor-pointer"
                      aria-label={`View details for ${product.name}`}
                    >
                      <EditorialPhotoFrame
                        src={product.imageUrl}
                        alt={product.name}
                        label={product.name}
                        sublabel="Special sample"
                        variant={idx % 3 === 0 ? 'blush' : idx % 3 === 1 ? 'cream' : 'sage'}
                        className="aspect-[4/5] w-full rounded-2xl"
                        imgClassName="group-hover:scale-105"
                      />
                    </button>

                    <div className="flex flex-col flex-1 p-6 gap-4">
                      <div className="space-y-1.5">
                        <p className="text-xs text-[#A95F73] dark:text-[#D99AA9]">
                          Special Bouquet
                        </p>
                        <h3 className="font-display text-2xl font-semibold text-[#45343A] dark:text-[#F7ECEE] leading-snug">
                          {product.name}
                        </h3>
                        <p className="text-sm font-medium tabular-nums text-[#45343A]/90 dark:text-[#F7ECEE]/90">
                          {priceText}
                        </p>
                        <p className="text-sm text-[#45343A]/70 dark:text-[#F7ECEE]/70 leading-relaxed line-clamp-2 pt-1">
                          {product.shortDescription}
                        </p>
                      </div>

                      <div className="mt-auto pt-3 flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => openDetails(product)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full border border-[#45343A]/15 dark:border-[#F7ECEE]/18 text-xs font-medium text-[#45343A] dark:text-[#F7ECEE] hover:border-[#C98294] hover:text-[#A95F73] dark:hover:text-[#F8DDE3] whitespace-nowrap transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View Details</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openOrder(product)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-[#C98294] hover:bg-[#A95F73] text-white text-xs font-medium whitespace-nowrap transition-colors cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>Order Now</span>
                        </button>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          </section>
        )}

        {/* ADDITIONAL CATEGORY ROWS (automatically appear when owner adds images in Admin) */}
        {extraCategoryRows.map(({ category, items }) => (
          <section
            key={`row-${category.id}`}
            id={`category-${category.slug || category.id}`}
            className="py-20 sm:py-24 px-5 sm:px-8 max-w-7xl mx-auto border-t border-[#45343A]/8 dark:border-[#F7ECEE]/8 scroll-mt-20"
          >
            <div className="space-y-2.5 max-w-xl mb-10">
              <p className="text-xs font-medium tracking-wide text-[#A95F73] dark:text-[#D99AA9]">
                {category.name}
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-semibold text-[#45343A] dark:text-[#F7ECEE]">
                {category.name}.
              </h2>
              <p className="text-sm sm:text-base text-[#45343A]/72 dark:text-[#F7ECEE]/72">
                {category.description || `Scroll right to explore our handcrafted ${category.name.toLowerCase()}.`}
              </p>
            </div>

            <div
              className="flex gap-6 lg:gap-7 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-4 -mx-5 px-5 sm:mx-0 sm:px-0 [scrollbar-width:thin]"
              aria-label={`${category.name} — scroll right to view more`}
            >
              {items.map((product, idx) => {
                const priceText = formatProductPrice(
                  product.price,
                  product.priceLabel,
                  settings.currencySymbol
                );

                return (
                  <motion.article
                    key={`catrow-${category.id}-${product.id}`}
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.12 }}
                    transition={{ duration: 0.42, delay: Math.min(idx * 0.05, 0.2) }}
                    className="group snap-start shrink-0 w-[85%] sm:w-[48%] lg:w-[31.5%] flex flex-col rounded-3xl bg-white dark:bg-[#261C21] overflow-hidden shadow-[0_12px_36px_-22px_rgba(69,52,58,0.2)] hover:-translate-y-1 hover:shadow-[0_22px_48px_-24px_rgba(69,52,58,0.26)] transition-all duration-300"
                  >
                    <button
                      type="button"
                      onClick={() => openDetails(product)}
                      className="block w-full p-3 pb-0 text-left cursor-pointer"
                      aria-label={`View details for ${product.name}`}
                    >
                      <EditorialPhotoFrame
                        src={product.imageUrl}
                        alt={product.name}
                        label={product.name}
                        sublabel={category.name}
                        variant={idx % 3 === 0 ? 'blush' : idx % 3 === 1 ? 'cream' : 'sage'}
                        className="aspect-[4/5] w-full rounded-2xl"
                        imgClassName="group-hover:scale-105"
                      />
                    </button>

                    <div className="flex flex-col flex-1 p-6 gap-4">
                      <div className="space-y-1.5">
                        <p className="text-xs text-[#A95F73] dark:text-[#D99AA9]">
                          {category.name}
                        </p>
                        <h3 className="font-display text-2xl font-semibold text-[#45343A] dark:text-[#F7ECEE] leading-snug">
                          {product.name}
                        </h3>
                        <p className="text-sm font-medium tabular-nums text-[#45343A]/90 dark:text-[#F7ECEE]/90">
                          {priceText}
                        </p>
                        <p className="text-sm text-[#45343A]/70 dark:text-[#F7ECEE]/70 leading-relaxed line-clamp-2 pt-1">
                          {product.shortDescription}
                        </p>
                      </div>

                      <div className="mt-auto pt-3 flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => openDetails(product)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full border border-[#45343A]/15 dark:border-[#F7ECEE]/18 text-xs font-medium text-[#45343A] dark:text-[#F7ECEE] hover:border-[#C98294] hover:text-[#A95F73] dark:hover:text-[#F8DDE3] whitespace-nowrap transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View Details</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openOrder(product)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-[#C98294] hover:bg-[#A95F73] text-white text-xs font-medium whitespace-nowrap transition-colors cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>Order Now</span>
                        </button>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          </section>
        ))}

        {/* 4. WHY CHOOSE BLUSH & BLOOM? */}
        <section className="py-20 sm:py-24 px-5 sm:px-8 border-y border-[#45343A]/8 dark:border-[#F7ECEE]/8 bg-white/60 dark:bg-[#21171C]">
          <div className="max-w-7xl mx-auto">
            <div className="max-w-xl mx-auto text-center space-y-2.5 mb-14">
              <p className="text-xs font-medium tracking-wide text-[#A95F73] dark:text-[#D99AA9]">
                Our Promise
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-semibold text-[#45343A] dark:text-[#F7ECEE]">
                Why Choose Blush &amp; Bloom?
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
              {WHY_FEATURES.map((feat, idx) => {
                const Icon = feat.icon;
                return (
                  <motion.div
                    key={feat.title}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.4, delay: idx * 0.06 }}
                    className="group p-7 rounded-3xl bg-[#FFF8F3] dark:bg-[#2A1F24] hover:-translate-y-1 transition-transform duration-300 shadow-[0_10px_30px_-22px_rgba(69,52,58,0.18)] text-center space-y-4"
                  >
                    <div className="w-12 h-12 mx-auto rounded-full bg-[#F8DDE3]/75 dark:bg-[#3A2830] text-[#A95F73] dark:text-[#F8DDE3] flex items-center justify-center group-hover:scale-105 transition-transform duration-300">
                      <Icon className="w-5 h-5" strokeWidth={1.6} />
                    </div>
                    <h3 className="font-display text-2xl font-semibold text-[#45343A] dark:text-[#F7ECEE]">
                      {feat.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-[#45343A]/72 dark:text-[#F7ECEE]/72">
                      {feat.description}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 5. CUSTOM BOUQUET SECTION */}
        <CustomBouquetForm categories={categories} whatsappNumber={settings.whatsappNumber} />

        {/* 7. ABOUT US */}
        <section
          id="about"
          className="py-20 sm:py-28 px-5 sm:px-8 bg-white/65 dark:bg-[#21171C] border-y border-[#45343A]/8 dark:border-[#F7ECEE]/8 scroll-mt-20"
        >
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5 }}
              className="lg:col-span-6 grid grid-cols-12 gap-4 sm:gap-5 items-end"
            >
              <div className="col-span-7">
                <EditorialPhotoFrame
                  src={settings.aboutImages[0]}
                  alt={ABOUT_SLOT_LABELS[0]}
                  label={ABOUT_SLOT_LABELS[0]}
                  sublabel="Upload creator portrait in /admin → Settings"
                  variant="cream"
                  className="aspect-[3/4] rounded-[2rem] shadow-[0_20px_50px_-26px_rgba(69,52,58,0.22)]"
                />
              </div>
              <div className="col-span-5 pb-6">
                <EditorialPhotoFrame
                  src={settings.aboutImages[1]}
                  alt={ABOUT_SLOT_LABELS[1]}
                  label={ABOUT_SLOT_LABELS[1]}
                  sublabel="Crafting process"
                  variant="sage"
                  compact
                  className="aspect-[4/5] rounded-[1.75rem] shadow-[0_18px_42px_-24px_rgba(69,52,58,0.22)]"
                />
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="lg:col-span-6 space-y-5"
            >
              <p className="text-xs font-medium tracking-wide text-[#A95F73] dark:text-[#D99AA9]">
                About Blush &amp; Bloom
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-semibold text-[#45343A] dark:text-[#F7ECEE] leading-tight">
                Handcrafted With Love, Made to Last.
              </h2>
              <div className="space-y-4 text-sm sm:text-base leading-relaxed text-[#45343A]/78 dark:text-[#F7ECEE]/78 max-w-xl">
                <p>
                  At Blush &amp; Bloom, we believe flowers are more than just gifts. They are little
                  expressions of love, happiness, and unforgettable memories.
                </p>
                <p>
                  Our handmade pipe-cleaner bouquets are thoughtfully designed and crafted to bring
                  beauty and joy to every special occasion.
                </p>
                <p>
                  From delicate roses to colourful tulips, every creation carries a little piece of
                  creativity and a whole lot of love.
                </p>
                <p className="font-display italic text-2xl text-[#A95F73] dark:text-[#F8DDE3] pt-2">
                  Because some flowers deserve to stay forever.
                </p>
              </div>
            </motion.div>
          </div>
        </section>

        {/* 8. HOW TO ORDER */}
        <section className="py-20 sm:py-24 px-5 sm:px-8 max-w-6xl mx-auto">
          <div className="max-w-xl mx-auto text-center space-y-2.5 mb-14">
            <p className="text-xs font-medium tracking-wide text-[#A95F73] dark:text-[#D99AA9]">
              Simple Process
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-semibold text-[#45343A] dark:text-[#F7ECEE]">
              How to Order
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-10">
            {ORDER_STEPS.map((item, idx) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.42, delay: idx * 0.08 }}
                className="relative pt-6 border-t border-[#C98294]/35 dark:border-[#D99AA9]/30 space-y-3"
              >
                <p className="text-xs font-medium tracking-[0.14em] tabular-nums text-[#A95F73] dark:text-[#D99AA9]">
                  Step {item.step}
                </p>
                <h3 className="font-display text-3xl font-semibold text-[#45343A] dark:text-[#F7ECEE]">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-[#45343A]/72 dark:text-[#F7ECEE]/72">
                  {item.description}
                </p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* 9. TESTIMONIALS */}
        <TestimonialsCarousel testimonials={testimonials} />

        {/* 10. INSTAGRAM SECTION */}
        <section className="py-20 sm:py-28 px-5 sm:px-8 max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="space-y-2.5 max-w-xl">
              <p className="text-xs font-medium tracking-wide text-[#A95F73] dark:text-[#D99AA9]">
                Instagram
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-semibold text-[#45343A] dark:text-[#F7ECEE]">
                Follow Our Little World of Flowers.
              </h2>
              <p className="text-sm sm:text-base text-[#45343A]/72 dark:text-[#F7ECEE]/72">
                More blooms, more creativity, and more handmade happiness.
              </p>
            </div>
            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full border border-[#45343A]/20 dark:border-[#F7ECEE]/25 hover:border-[#C98294] hover:text-[#A95F73] dark:hover:text-[#F8DDE3] text-sm font-medium whitespace-nowrap shrink-0 transition-colors"
            >
              <Instagram className="w-4 h-4" />
              <span>{instagramHandle ? `@${instagramHandle}` : 'Follow on Instagram'}</span>
            </a>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {[0, 1, 2, 3, 4, 5].map((slotIdx) => (
              <a
                key={slotIdx}
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`View Blush & Bloom Instagram post ${slotIdx + 1}`}
                className="group block rounded-2xl overflow-hidden shadow-[0_10px_28px_-18px_rgba(69,52,58,0.2)]"
              >
                <EditorialPhotoFrame
                  src={settings.instagramImages[slotIdx]}
                  alt={`Instagram post ${slotIdx + 1}`}
                  label={`Post ${slotIdx + 1}`}
                  sublabel="Add in /admin"
                  variant={slotIdx % 3 === 0 ? 'blush' : slotIdx % 3 === 1 ? 'cream' : 'sage'}
                  className="aspect-square w-full rounded-2xl"
                  imgClassName="group-hover:scale-105"
                  compact
                />
              </a>
            ))}
          </div>
        </section>

        {/* 11. CONTACT SECTION */}
        <section
          id="contact"
          className="py-20 sm:py-28 px-5 sm:px-8 bg-[#F8DDE3]/35 dark:bg-[#23191E] scroll-mt-20"
        >
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-3">
                <p className="text-xs font-medium tracking-wide text-[#A95F73] dark:text-[#D99AA9]">
                  Contact Us
                </p>
                <h2 className="font-display text-3xl sm:text-5xl font-semibold text-[#45343A] dark:text-[#F7ECEE] leading-tight">
                  Let&apos;s Create Something Beautiful.
                </h2>
                <p className="text-sm sm:text-base text-[#45343A]/72 dark:text-[#F7ECEE]/72 leading-relaxed">
                  Reach out for custom orders, event gifting, bulk keepsakes, or any questions
                  about our handmade bouquets.
                </p>
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <a
                  href={whatsappGeneralUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#25D366] hover:bg-[#1FB858] text-white text-sm font-medium whitespace-nowrap shadow-[0_10px_24px_-10px_rgba(37,211,102,0.55)] transition-colors"
                >
                  <WhatsAppIcon className="w-4 h-4" />
                  <span>Chat on WhatsApp</span>
                </a>
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-[#45343A]/20 dark:border-[#F7ECEE]/25 bg-white/60 dark:bg-[#2A1F24] hover:border-[#C98294] text-sm font-medium whitespace-nowrap transition-colors"
                >
                  <Instagram className="w-4 h-4" />
                  <span>Instagram</span>
                </a>
              </div>

              <div className="space-y-3 pt-4 text-sm text-[#45343A]/80 dark:text-[#F7ECEE]/80">
                {settings.businessEmail && (
                  <div className="flex items-center gap-3">
                    <Mail className="w-4 h-4 text-[#A95F73] dark:text-[#D99AA9] shrink-0" />
                    <a
                      href={`mailto:${settings.businessEmail}`}
                      className="hover:text-[#A95F73] transition-colors"
                    >
                      {settings.businessEmail}
                    </a>
                  </div>
                )}
                {settings.businessLocation && (
                  <div className="flex items-center gap-3">
                    <MapPin className="w-4 h-4 text-[#A95F73] dark:text-[#D99AA9] shrink-0" />
                    <span>{settings.businessLocation}</span>
                  </div>
                )}
                {!settings.businessEmail && !settings.businessLocation && (
                  <p className="text-xs text-[#45343A]/60 dark:text-[#F7ECEE]/60">
                    {settings.whatsappNumber
                      ? `WhatsApp: +${settings.whatsappNumber.replace(/[^\d]/g, '')} · `
                      : ''}
                    Add your Instagram username, email, and location anytime inside the Admin
                    Dashboard → Store Settings.
                  </p>
                )}
              </div>
            </div>

            <div className="lg:col-span-7 rounded-3xl bg-[#FFF8F3] dark:bg-[#2A1F24] p-7 sm:p-10 shadow-[0_20px_54px_-28px_rgba(69,52,58,0.22)]">
              {enquirySent ? (
                <div className="py-8 text-center space-y-4">
                  <div className="w-12 h-12 mx-auto rounded-full bg-[#A8B5A0]/20 text-[#5B6F52] dark:text-[#B5C2AD] flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h3 className="font-display text-3xl font-semibold">Message Received</h3>
                  <p className="text-sm text-[#45343A]/75 dark:text-[#F7ECEE]/75 max-w-sm mx-auto">
                    Thank you for writing to Blush &amp; Bloom. We&apos;ll review your enquiry and
                    get back to you shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => setEnquirySent(false)}
                    className="px-6 py-2.5 rounded-full border border-[#45343A]/15 dark:border-[#F7ECEE]/20 text-sm font-medium hover:border-[#C98294] transition-colors cursor-pointer"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleEnquirySubmit} noValidate className="space-y-5">
                  <h3 className="font-display text-2xl font-semibold">Send an Enquiry</h3>
                  {enquiryFailed && (
                    <p className="text-xs text-[#A95F73] bg-[#F8DDE3]/50 dark:bg-[#3A232B] px-4 py-3 rounded-xl">
                      {enquiryFailed}
                    </p>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="block text-xs font-medium mb-1.5 text-[#45343A]/85 dark:text-[#F7ECEE]/85"
                      >
                        Name *
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        required
                        maxLength={100}
                        placeholder="Your name"
                        value={enquiry.name}
                        onChange={(e) => setEnquiry({ ...enquiry, name: e.target.value })}
                        className="w-full rounded-xl bg-white dark:bg-[#1E1519] border border-[#45343A]/15 dark:border-[#F7ECEE]/15 px-4 py-3 text-sm focus:border-[#C98294] focus:outline-none"
                      />
                      {enquiryErrors.name && (
                        <p className="mt-1 text-xs text-[#A95F73]">{enquiryErrors.name}</p>
                      )}
                    </div>
                    <div>
                      <label
                        htmlFor="contact-phone"
                        className="block text-xs font-medium mb-1.5 text-[#45343A]/85 dark:text-[#F7ECEE]/85"
                      >
                        Phone / WhatsApp
                      </label>
                      <input
                        id="contact-phone"
                        type="tel"
                        maxLength={30}
                        placeholder="Optional"
                        value={enquiry.phone}
                        onChange={(e) => setEnquiry({ ...enquiry, phone: e.target.value })}
                        className="w-full rounded-xl bg-white dark:bg-[#1E1519] border border-[#45343A]/15 dark:border-[#F7ECEE]/15 px-4 py-3 text-sm focus:border-[#C98294] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs font-medium mb-1.5 text-[#45343A]/85 dark:text-[#F7ECEE]/85"
                    >
                      Email
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      maxLength={160}
                      placeholder="you@example.com (optional)"
                      value={enquiry.email}
                      onChange={(e) => setEnquiry({ ...enquiry, email: e.target.value })}
                      className="w-full rounded-xl bg-white dark:bg-[#1E1519] border border-[#45343A]/15 dark:border-[#F7ECEE]/15 px-4 py-3 text-sm focus:border-[#C98294] focus:outline-none"
                    />
                    {enquiryErrors.email && (
                      <p className="mt-1 text-xs text-[#A95F73]">{enquiryErrors.email}</p>
                    )}
                  </div>
                  <div>
                    <label
                      htmlFor="contact-message"
                      className="block text-xs font-medium mb-1.5 text-[#45343A]/85 dark:text-[#F7ECEE]/85"
                    >
                      Message *
                    </label>
                    <textarea
                      id="contact-message"
                      rows={4}
                      required
                      maxLength={1500}
                      placeholder="Tell us how we can help..."
                      value={enquiry.message}
                      onChange={(e) => setEnquiry({ ...enquiry, message: e.target.value })}
                      className="w-full rounded-xl bg-white dark:bg-[#1E1519] border border-[#45343A]/15 dark:border-[#F7ECEE]/15 px-4 py-3 text-sm focus:border-[#C98294] focus:outline-none resize-none"
                    />
                    {enquiryErrors.message && (
                      <p className="mt-1 text-xs text-[#A95F73]">{enquiryErrors.message}</p>
                    )}
                  </div>
                  <button
                    type="submit"
                    disabled={enquirySubmitting}
                    className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-[#45343A] hover:bg-[#C98294] dark:bg-[#C98294] dark:hover:bg-[#A95F73] text-white text-sm font-medium transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    {enquirySubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Sending...</span>
                      </>
                    ) : (
                      <span>Send Message</span>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>
      </main>

      <Footer />

      <WhatsAppFloatingButton />

      <ProductDetailModal
        product={selectedProduct}
        initialOrderMode={orderModalOpen}
        whatsappNumber={settings.whatsappNumber}
        currencySymbol={settings.currencySymbol}
        onClose={() => {
          setSelectedProduct(null);
          setOrderModalOpen(false);
        }}
      />
    </div>
  );
}
