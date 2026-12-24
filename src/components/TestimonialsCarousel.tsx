import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Star } from 'lucide-react';
import { Testimonial } from '../types';

interface TestimonialsCarouselProps {
  testimonials: Testimonial[];
}

export function TestimonialsCarousel({ testimonials }: TestimonialsCarouselProps) {
  const [index, setIndex] = useState(0);

  if (testimonials.length === 0) return null;

  const safeIndex = index % testimonials.length;
  const current = testimonials[safeIndex];

  const handlePrev = () => {
    setIndex((prev) => (prev - 1 + testimonials.length) % testimonials.length);
  };

  const handleNext = () => {
    setIndex((prev) => (prev + 1) % testimonials.length);
  };

  return (
    <section className="py-20 sm:py-28 px-5 sm:px-8 bg-[#F8DDE3]/35 dark:bg-[#23191E]">
      <div className="max-w-4xl mx-auto">
        <div className="text-center space-y-3 mb-12">
          <p className="text-xs font-medium tracking-wide text-[#A95F73] dark:text-[#D99AA9]">
            Testimonials
          </p>
          <h2 className="font-display text-3xl sm:text-5xl font-semibold text-[#45343A] dark:text-[#F7ECEE]">
            Love Notes From Our Customers.
          </h2>
        </div>

        <div className="relative rounded-3xl bg-white dark:bg-[#2C2026] px-7 py-12 sm:px-14 sm:py-16 shadow-[0_18px_50px_-28px_rgba(69,52,58,0.2)] text-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-6"
            >
              {/* Stars */}
              <div
                className="flex items-center justify-center gap-1 text-[#C98294] dark:text-[#D99AA9]"
                aria-label={`${current.rating} out of 5 stars`}
              >
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className="w-4 h-4"
                    fill={star <= current.rating ? 'currentColor' : 'none'}
                    strokeWidth={1.5}
                  />
                ))}
              </div>

              {current.isSample && (
                <p className="text-[11px] font-medium tracking-wide text-[#A95F73] dark:text-[#D99AA9]">
                  Sample Placeholder — Replace with verified customer review in /admin
                </p>
              )}

              <blockquote className="font-display text-2xl sm:text-3xl leading-snug text-[#45343A] dark:text-[#F7ECEE] max-w-2xl mx-auto">
                “{current.review}”
              </blockquote>

              <div className="flex flex-col items-center gap-2 pt-2">
                {current.photoUrl && (
                  <img
                    src={current.photoUrl}
                    alt={current.customerName}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-full object-cover border-[3px] border-[#C98294]/75 dark:border-[#D99AA9]/70"
                  />
                )}
                <p className="text-sm font-semibold text-[#45343A] dark:text-[#F7ECEE]">
                  {current.customerName}
                </p>
                {current.occasion && (
                  <p className="text-xs text-[#45343A]/60 dark:text-[#F7ECEE]/60">
                    {current.occasion}
                  </p>
                )}
              </div>
            </motion.div>
          </AnimatePresence>

          {testimonials.length > 1 && (
            <div className="mt-10 flex items-center justify-center gap-5">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous love note"
                className="w-10 h-10 rounded-full border border-[#45343A]/15 dark:border-[#F7ECEE]/20 flex items-center justify-center text-[#45343A] dark:text-[#F7ECEE] hover:border-[#C98294] hover:text-[#A95F73] transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs tabular-nums text-[#45343A]/65 dark:text-[#F7ECEE]/65">
                {safeIndex + 1} / {testimonials.length}
              </span>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next love note"
                className="w-10 h-10 rounded-full border border-[#45343A]/15 dark:border-[#F7ECEE]/20 flex items-center justify-center text-[#45343A] dark:text-[#F7ECEE] hover:border-[#C98294] hover:text-[#A95F73] transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
