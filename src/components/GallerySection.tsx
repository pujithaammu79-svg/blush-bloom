import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';
import { GalleryItem } from '../types';
import { EditorialPhotoFrame } from './BotanicalVisuals';

interface GallerySectionProps {
  items: GalleryItem[];
}

export function GallerySection({ items }: GallerySectionProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const selectedItem = selectedIndex !== null ? items[selectedIndex] : null;

  useEffect(() => {
    if (selectedIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedIndex(null);
      if (e.key === 'ArrowRight') {
        setSelectedIndex((prev) => (prev === null ? null : (prev + 1) % items.length));
      }
      if (e.key === 'ArrowLeft') {
        setSelectedIndex((prev) =>
          prev === null ? null : (prev - 1 + items.length) % items.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedIndex, items.length]);

  const aspectClass = (aspect: GalleryItem['aspectRatio']) => {
    if (aspect === 'portrait') return 'aspect-[3/4]';
    if (aspect === 'landscape') return 'aspect-[4/3]';
    return 'aspect-square';
  };

  return (
    <section
      id="gallery"
      className="py-20 sm:py-28 px-5 sm:px-8 max-w-7xl mx-auto scroll-mt-20"
    >
      <div className="max-w-2xl mx-auto text-center space-y-3 mb-14">
        <p className="text-xs font-medium tracking-wide text-[#A95F73] dark:text-[#D99AA9]">
          Gallery
        </p>
        <h2 className="font-display text-3xl sm:text-5xl font-semibold text-[#45343A] dark:text-[#F7ECEE]">
          A Little Gallery of Happiness.
        </h2>
        <p className="text-sm sm:text-base text-[#45343A]/72 dark:text-[#F7ECEE]/72">
          A curated look at our handcrafted bouquets, colour palettes, and delicate wrapping details.
        </p>
      </div>

      {/* Responsive masonry-style layout */}
      <div className="columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6">
        {items.map((item, idx) => (
          <motion.button
            key={item.id}
            type="button"
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.45, delay: Math.min(idx * 0.05, 0.25) }}
            onClick={() => setSelectedIndex(idx)}
            className="group relative block w-full break-inside-avoid rounded-2xl overflow-hidden text-left shadow-[0_10px_30px_-18px_rgba(69,52,58,0.22)] hover:shadow-[0_18px_40px_-18px_rgba(69,52,58,0.3)] transition-shadow duration-300 cursor-pointer"
          >
            <EditorialPhotoFrame
              src={item.imageUrl}
              alt={item.title}
              label={item.title}
              sublabel={item.categoryName || 'Photo slot ready in /admin'}
              variant={idx % 3 === 0 ? 'blush' : idx % 3 === 1 ? 'cream' : 'sage'}
              className={`w-full rounded-2xl ${aspectClass(item.aspectRatio)}`}
              imgClassName="group-hover:scale-105"
              compact
            />

            <div className="absolute inset-x-0 bottom-0 p-4 rounded-b-2xl bg-gradient-to-t from-[#1B1317]/70 via-[#1B1317]/25 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-between gap-3">
              <div className="text-white">
                <p className="font-display text-lg leading-tight">{item.title}</p>
                {item.categoryName && (
                  <p className="text-[11px] text-white/80">{item.categoryName}</p>
                )}
              </div>
              <Maximize2 className="w-4 h-4 text-white/90 shrink-0" />
            </div>
          </motion.button>
        ))}
      </div>

      {/* Lightbox Modal */}
      <AnimatePresence>
        {selectedItem && selectedIndex !== null && (
          <motion.div
            key="lightbox-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setSelectedIndex(null)}
            className="fixed inset-0 z-50 bg-[#1B1317]/82 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
            role="dialog"
            aria-modal="true"
            aria-label={selectedItem.title}
          >
            <button
              type="button"
              onClick={() => setSelectedIndex(null)}
              aria-label="Close lightbox"
              className="absolute top-5 right-5 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {items.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedIndex((selectedIndex - 1 + items.length) % items.length);
                  }}
                  aria-label="Previous image"
                  className="hidden sm:flex absolute left-6 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedIndex((selectedIndex + 1) % items.length);
                  }}
                  aria-label="Next image"
                  className="hidden sm:flex absolute right-6 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            <motion.div
              key={selectedItem.id}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl rounded-3xl overflow-hidden bg-[#FFF8F3] dark:bg-[#261C21] shadow-2xl"
            >
              <EditorialPhotoFrame
                src={selectedItem.imageUrl}
                alt={selectedItem.title}
                label={selectedItem.title}
                sublabel="Upload this gallery image in /admin → Gallery"
                className="w-full max-h-[65vh] aspect-[4/3] rounded-t-3xl"
                variant="blush"
              />
              <div className="p-6 text-center space-y-1.5">
                {selectedItem.categoryName && (
                  <p className="text-xs text-[#A95F73] dark:text-[#D99AA9]">
                    {selectedItem.categoryName}
                  </p>
                )}
                <h3 className="font-display text-2xl font-semibold text-[#45343A] dark:text-[#F7ECEE]">
                  {selectedItem.title}
                </h3>
                {selectedItem.caption && (
                  <p className="text-sm text-[#45343A]/75 dark:text-[#F7ECEE]/75 max-w-lg mx-auto">
                    {selectedItem.caption}
                  </p>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
