import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, MessageCircle } from 'lucide-react';
import { buildProductWhatsAppMessage, buildWhatsAppUrl } from '../lib/whatsapp';
import { EditorialPhotoFrame } from './BotanicalVisuals';

export interface HeroSlide {
  src: string;
  title: string;
  subtitle: string;
}

interface HeroBouquetCarouselProps {
  slides: HeroSlide[];
  whatsappNumber: string;
  onSelectSlide?: (index: number) => void;
  onOrderSlide?: (index: number) => void;
}

export function HeroBouquetCarousel({
  slides,
  whatsappNumber,
  onSelectSlide,
  onOrderSlide,
}: HeroBouquetCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    const handleScroll = () => {
      const children = Array.from(el.children) as HTMLElement[];
      if (children.length === 0) return;
      const trackLeft = el.scrollLeft + 24;
      let closestIdx = 0;
      let closestDist = Infinity;
      children.forEach((child, idx) => {
        const dist = Math.abs(child.offsetLeft - trackLeft);
        if (dist < closestDist) {
          closestDist = dist;
          closestIdx = idx;
        }
      });
      setActiveIndex(closestIdx);
    };

    el.addEventListener('scroll', handleScroll, { passive: true });
    return () => el.removeEventListener('scroll', handleScroll);
  }, [slides.length]);

  const scrollToSlide = (idx: number) => {
    const el = trackRef.current;
    if (!el) return;
    const bounded = ((idx % slides.length) + slides.length) % slides.length;
    const child = el.children[bounded] as HTMLElement | undefined;
    if (child) {
      el.scrollTo({ left: child.offsetLeft - 4, behavior: 'smooth' });
      setActiveIndex(bounded);
    }
  };

  return (
    <div className="relative w-full space-y-4">
      {/* Horizontal snap-scroll track with peeking next bouquet */}
      <div
        ref={trackRef}
        className="flex gap-4 sm:gap-5 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-3 -mx-5 px-5 sm:mx-0 sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        aria-label="Sample handmade bouquet carousel — scroll right to view more"
      >
        {slides.map((slide, idx) => {
          const waUrl = buildWhatsAppUrl(
            whatsappNumber,
            buildProductWhatsAppMessage(slide.title)
          );
          return (
            <div
              key={`${slide.title}-${idx}`}
              className="snap-start shrink-0 w-[82%] sm:w-[70%] lg:w-[68%] group"
            >
              <div className="relative rounded-[2rem] overflow-hidden bg-white dark:bg-[#261C21] shadow-[0_24px_60px_-28px_rgba(69,52,58,0.3)]">
                <button
                  type="button"
                  onClick={() => onSelectSlide?.(idx)}
                  className="block w-full text-left cursor-pointer"
                  aria-label={`View details for ${slide.title}`}
                >
                  <EditorialPhotoFrame
                    src={slide.src}
                    alt={slide.title}
                    label={slide.title}
                    sublabel={slide.subtitle}
                    variant={idx % 3 === 0 ? 'cream' : idx % 3 === 1 ? 'blush' : 'sage'}
                    className="aspect-[3/4] max-h-[500px] w-full rounded-[2rem]"
                    imgClassName="group-hover:scale-[1.03]"
                  />
                </button>

                {/* Measured gradient scrim with title & quick WhatsApp */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 p-5 sm:p-6 bg-gradient-to-t from-[#1B1317]/82 via-[#1B1317]/40 to-transparent flex items-end justify-between gap-3">
                  <div className="text-white min-w-0">
                    <p className="text-[11px] tracking-wide text-[#F8DDE3] truncate">
                      {slide.subtitle}
                    </p>
                    <p className="font-display text-2xl sm:text-[26px] font-semibold leading-tight">
                      {slide.title}
                    </p>
                  </div>
                  {onOrderSlide ? (
                    <button
                      type="button"
                      onClick={() => onOrderSlide(idx)}
                      aria-label={`Order ${slide.title}`}
                      className="pointer-events-auto w-10 h-10 rounded-full bg-[#C98294] hover:bg-[#A95F73] text-white flex items-center justify-center shrink-0 transition-colors shadow-md cursor-pointer"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </button>
                  ) : (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Order ${slide.title} on WhatsApp`}
                      className="pointer-events-auto w-10 h-10 rounded-full bg-[#C98294] hover:bg-[#A95F73] text-white flex items-center justify-center shrink-0 transition-colors shadow-md"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Scroll controls & slide indicator */}
      <div className="flex items-center justify-between gap-4 px-1">
        <p className="text-xs text-[#45343A]/68 dark:text-[#F7ECEE]/70">
          Scroll right to see more bouquets
          <span className="mx-2 opacity-50" aria-hidden="true">·</span>
          <span className="tabular-nums font-medium text-[#A95F73] dark:text-[#D99AA9]">
            {activeIndex + 1} / {slides.length}
          </span>
        </p>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:flex items-center gap-1.5 mr-2">
            {slides.map((s, idx) => (
              <button
                key={`${s.title}-${idx}`}
                type="button"
                onClick={() => scrollToSlide(idx)}
                aria-label={`Go to ${s.title}`}
                className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                  idx === activeIndex
                    ? 'w-6 bg-[#C98294]'
                    : 'w-1.5 bg-[#C98294]/30 hover:bg-[#C98294]/60'
                }`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => scrollToSlide(activeIndex - 1)}
            aria-label="Scroll to previous bouquet"
            className="w-9 h-9 rounded-full border border-[#45343A]/15 dark:border-[#F7ECEE]/20 bg-white/75 dark:bg-[#261C21] flex items-center justify-center text-[#45343A] dark:text-[#F7ECEE] hover:border-[#C98294] hover:text-[#A95F73] transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollToSlide(activeIndex + 1)}
            aria-label="Scroll to next bouquet"
            className="w-9 h-9 rounded-full border border-[#45343A]/15 dark:border-[#F7ECEE]/20 bg-white/75 dark:bg-[#261C21] flex items-center justify-center text-[#45343A] dark:text-[#F7ECEE] hover:border-[#C98294] hover:text-[#A95F73] transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
