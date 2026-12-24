import { useState } from 'react';
import { ImagePlus } from 'lucide-react';

export const BRAND_LOGO_SRC = '/assets/aistudio/Blush___Bloom_Floral_Emblem_caee73c8.png';

export function BlushBloomMark({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <img
      src={BRAND_LOGO_SRC}
      alt="Blush & Bloom"
      className={`rounded-full object-cover shrink-0 shadow-[0_2px_10px_-3px_rgba(201,130,148,0.45)] ${className}`}
    />
  );
}

export function BotanicalSprig({
  className = 'w-40 h-40',
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 180 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M28 158C52 128 84 82 148 28"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinecap="round"
      />
      <path
        d="M64 114C50 100 48 80 58 64C74 72 78 96 64 114Z"
        stroke="currentColor"
        strokeWidth="0.95"
        strokeLinejoin="round"
      />
      <path
        d="M92 84C92 64 106 46 126 42C128 60 114 78 92 84Z"
        stroke="currentColor"
        strokeWidth="0.95"
        strokeLinejoin="round"
      />
      <path
        d="M108 68C126 70 142 82 148 98C128 100 112 88 108 68Z"
        stroke="currentColor"
        strokeWidth="0.95"
        strokeLinejoin="round"
      />
      <path
        d="M78 100C96 102 112 116 116 134C96 134 80 120 78 100Z"
        stroke="currentColor"
        strokeWidth="0.95"
        strokeLinejoin="round"
      />
      <circle cx="148" cy="28" r="5" stroke="currentColor" strokeWidth="0.95" />
    </svg>
  );
}

interface EditorialPhotoFrameProps {
  src?: string;
  alt: string;
  label?: string;
  sublabel?: string;
  className?: string;
  imgClassName?: string;
  variant?: 'blush' | 'cream' | 'sage';
  compact?: boolean;
}

/**
 * Displays uploaded bouquet photography when present; otherwise renders an intentional,
 * minimalist botanical studio canvas ready for the owner's real photographs (no fake stock photos).
 */
export function EditorialPhotoFrame({
  src,
  alt,
  label,
  sublabel,
  className = '',
  imgClassName = '',
  variant = 'blush',
  compact = false,
}: EditorialPhotoFrameProps) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src && src.trim().length > 0 && !failed);

  const surfaceStyles: Record<'blush' | 'cream' | 'sage', string> = {
    blush:
      'bg-gradient-to-br from-[#FBECEF] via-[#F8DDE3] to-[#F2CDD6] dark:from-[#34232B] dark:via-[#2A1D23] dark:to-[#22171D]',
    cream:
      'bg-gradient-to-br from-[#FFFFFF] via-[#FFF6F0] to-[#F6E6E9] dark:from-[#2C2126] dark:via-[#261C21] dark:to-[#1F171B]',
    sage:
      'bg-gradient-to-br from-[#F4F6F2] via-[#EBEFE8] to-[#F7EAEB] dark:from-[#252823] dark:via-[#221F21] dark:to-[#2A1E24]',
  };

  if (showImage) {
    return (
      <div
        className={`relative overflow-hidden bg-[#F8DDE3]/40 dark:bg-[#2A1F24] border-4 border-[#C98294]/75 dark:border-[#D99AA9]/70 ring-1 ring-inset ring-white/50 dark:ring-white/15 ${className}`}
      >
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className={`w-full h-full object-cover transition-transform duration-700 ease-out ${imgClassName}`}
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden flex flex-col items-center justify-center text-center select-none border-4 border-[#C98294]/65 dark:border-[#D99AA9]/60 ${surfaceStyles[variant]} ${className}`}
      role="img"
      aria-label={alt}
    >
      <div className="pointer-events-none absolute inset-3 rounded-[inherit] border border-[#C98294]/25 dark:border-[#D99AA9]/20" />
      <BotanicalSprig className="pointer-events-none absolute -right-6 -bottom-6 w-36 h-36 text-[#C98294]/25 dark:text-[#D99AA9]/20" />
      <div className={`relative z-10 flex flex-col items-center ${compact ? 'px-4 gap-2' : 'px-6 gap-3'}`}>
        <div
          className={`rounded-full flex items-center justify-center border border-[#C98294]/30 dark:border-[#D99AA9]/25 text-[#A95F73] dark:text-[#D99AA9] bg-white/55 dark:bg-[#1B1317]/40 ${
            compact ? 'w-10 h-10' : 'w-12 h-12'
          }`}
        >
          <ImagePlus className={compact ? 'w-4 h-4' : 'w-5 h-5'} strokeWidth={1.5} />
        </div>
        {label && (
          <p
            className={`font-display font-medium text-[#45343A] dark:text-[#F7ECEE] leading-tight max-w-[20ch] ${
              compact ? 'text-base' : 'text-xl'
            }`}
          >
            {label}
          </p>
        )}
        {sublabel && (
          <p className="text-[11px] tracking-wide text-[#45343A]/65 dark:text-[#F7ECEE]/65 max-w-[26ch] leading-relaxed">
            {sublabel}
          </p>
        )}
      </div>
    </div>
  );
}
