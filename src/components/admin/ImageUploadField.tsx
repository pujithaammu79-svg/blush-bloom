import React, { useRef, useState } from 'react';
import { Loader2, Trash2, Upload } from 'lucide-react';
import { uploadImageFile } from '../../lib/firestore';
import { EditorialPhotoFrame } from '../BotanicalVisuals';

interface ImageUploadFieldProps {
  label: string;
  value: string;
  folder: 'products' | 'gallery' | 'testimonials' | 'storefront';
  onChange: (url: string) => void;
  previewAspect?: string;
}

export function ImageUploadField({
  label,
  value,
  folder,
  onChange,
  previewAspect = 'aspect-[4/3]',
}: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (JPG, PNG, or WebP).');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Image must be smaller than 10 MB.');
      return;
    }

    setError(null);
    setUploading(true);
    setProgress(0);
    try {
      const url = await uploadImageFile(file, folder, setProgress);
      onChange(url);
    } catch (err) {
      console.error('Storage upload error:', err);
      setError(
        'Upload failed. Make sure Firebase Storage is enabled and rules allow admin writes, or paste a direct https:// image URL below.'
      );
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#45343A]/85 dark:text-[#F7ECEE]/85">
          {label}
        </span>
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="inline-flex items-center gap-1 text-[11px] text-[#A95F73] hover:underline cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
            <span>Remove</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
        <div className="sm:col-span-4 rounded-xl overflow-hidden border border-[#45343A]/10 dark:border-[#F7ECEE]/10">
          <EditorialPhotoFrame
            src={value}
            alt={label}
            label="No photo yet"
            className={`w-full ${previewAspect}`}
            compact
          />
        </div>
        <div className="sm:col-span-8 space-y-2.5">
          <div className="flex items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#F8DDE3] dark:bg-[#3A2730] text-[#45343A] dark:text-[#F7ECEE] hover:bg-[#C98294] hover:text-white text-xs font-medium transition-colors disabled:opacity-60 cursor-pointer"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span className="tabular-nums">Uploading {progress}%</span>
                </>
              ) : (
                <>
                  <Upload className="w-3.5 h-3.5" />
                  <span>{value ? 'Replace Photo' : 'Upload Photo'}</span>
                </>
              )}
            </button>
          </div>
          <input
            type="text"
            value={value}
            maxLength={1000}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Or paste an https:// or /assets/... image path"
            className="w-full rounded-xl bg-white dark:bg-[#1E1519] border border-[#45343A]/15 dark:border-[#F7ECEE]/15 px-3.5 py-2 text-xs text-[#45343A] dark:text-[#F7ECEE] focus:border-[#C98294] focus:outline-none"
          />
          {error && <p className="text-[11px] text-[#A95F73] leading-snug">{error}</p>}
        </div>
      </div>
    </div>
  );
}
