import { useState } from 'react';
import { Crosshair, ExternalLink, Loader2, MapPin } from 'lucide-react';
import { fetchCurrentDeliveryLocation } from '../lib/geolocation';

interface LocationPickerFieldProps {
  id: string;
  label?: string;
  required?: boolean;
  value: string;
  mapUrl: string;
  error?: string;
  onChange: (address: string, mapUrl: string) => void;
  compact?: boolean;
}

export function LocationPickerField({
  id,
  label = 'Delivery Location',
  required = false,
  value,
  mapUrl,
  error,
  onChange,
  compact = false,
}: LocationPickerFieldProps) {
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const handleFetchLocation = async () => {
    setGeoError(null);
    setLocating(true);
    try {
      const result = await fetchCurrentDeliveryLocation();
      onChange(result.address, result.mapsUrl);
    } catch (err) {
      setGeoError(
        err instanceof Error
          ? err.message
          : 'Unable to fetch your location. Please type your address manually.'
      );
    } finally {
      setLocating(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="block text-xs font-medium text-[#45343A]/85 dark:text-[#F7ECEE]/85"
        >
          {label}
          {required ? ' *' : ''}
        </label>
        <button
          type="button"
          onClick={handleFetchLocation}
          disabled={locating}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F8DDE3]/80 dark:bg-[#3A2730] hover:bg-[#C98294] hover:text-white text-[#A95F73] dark:text-[#F8DDE3] text-[11px] font-medium whitespace-nowrap transition-colors disabled:opacity-60 cursor-pointer"
        >
          {locating ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Fetching location...</span>
            </>
          ) : (
            <>
              <Crosshair className="w-3.5 h-3.5" />
              <span>Use My Location</span>
            </>
          )}
        </button>
      </div>

      <div className="relative">
        <MapPin className="pointer-events-none absolute left-3.5 top-3 w-4 h-4 text-[#A95F73]/75 dark:text-[#D99AA9]/80" />
        <input
          id={id}
          type="text"
          required={required}
          maxLength={280}
          placeholder="Write flat/house no., street, landmark, city..."
          value={value}
          onChange={(e) => onChange(e.target.value, '')}
          className={`w-full rounded-xl bg-white dark:bg-[#1E1519] border border-[#45343A]/15 dark:border-[#F7ECEE]/15 pl-10 pr-4 ${
            compact ? 'py-2.5 text-xs sm:text-sm' : 'py-3 text-sm'
          } text-[#45343A] dark:text-[#F7ECEE] placeholder:text-[#45343A]/40 dark:placeholder:text-[#F7ECEE]/40 focus:border-[#C98294] focus:outline-none transition-colors`}
        />
      </div>

      {mapUrl && (
        <div className="flex items-center gap-2 text-[11px] text-[#4C6242] dark:text-[#B5C2AD]">
          <span>Current location fetched.</span>
          <a
            href={mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 underline underline-offset-2 hover:text-[#A95F73]"
          >
            <span>View map pin</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      )}

      {geoError && <p className="text-[11px] text-[#A95F73] leading-snug">{geoError}</p>}
      {error && <p className="text-xs text-[#A95F73]">{error}</p>}
    </div>
  );
}
