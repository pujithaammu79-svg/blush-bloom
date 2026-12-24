export interface FetchedLocation {
  address: string;
  latitude: number;
  longitude: number;
  mapsUrl: string;
}

/**
 * Fetches the customer's current GPS position via browser Geolocation and performs
 * a best-effort reverse geocode so the address field populates automatically.
 */
export function fetchCurrentDeliveryLocation(): Promise<FetchedLocation> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Location fetch is not supported on this device. Please type your address manually.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const latitude = Number(pos.coords.latitude.toFixed(6));
        const longitude = Number(pos.coords.longitude.toFixed(6));
        const mapsUrl = `https://maps.google.com/?q=${latitude},${longitude}`;
        let address = `${latitude}, ${longitude}`;

        try {
          const controller = new AbortController();
          const timer = window.setTimeout(() => controller.abort(), 5000);
          const res = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`,
            { signal: controller.signal }
          );
          window.clearTimeout(timer);

          if (res.ok) {
            const data = (await res.json()) as {
              locality?: string;
              city?: string;
              principalSubdivision?: string;
              countryName?: string;
              postcode?: string;
              localityInfo?: {
                administrative?: Array<{ name?: string; order?: number }>;
              };
            };
            const parts = [
              data.locality,
              data.city && data.city !== data.locality ? data.city : '',
              data.principalSubdivision,
              data.postcode,
              data.countryName,
            ]
              .map((p) => (p || '').trim())
              .filter(Boolean);

            if (parts.length > 0) {
              address = parts.join(', ');
            }
          }
        } catch {
          // Graceful fallback to coordinates + Google Maps link if reverse lookup fails
        }

        resolve({ address, latitude, longitude, mapsUrl });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(new Error('Location permission was denied. Please allow access or type your delivery address below.'));
        } else if (err.code === err.TIMEOUT) {
          reject(new Error('Fetching location timed out. Please try again or type your delivery address.'));
        } else {
          reject(new Error('Could not determine your location. Please type your delivery address manually.'));
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
    );
  });
}
