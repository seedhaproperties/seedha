import { Platform } from 'react-native';
import * as Location from 'expo-location';

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export type LiveLocationResult =
  | {
      status: 'success';
      coords: Coordinates;
      label: string;
      locality: string;
      city: string;
    }
  | {
      status: 'denied' | 'error';
      errorMessage: string;
    };

const KNOWN_HUBS = [
  { name: 'Madhurawada', city: 'Visakhapatnam', lat: 17.8015, lng: 83.3524 },
  { name: 'MVP Colony', city: 'Visakhapatnam', lat: 17.7447, lng: 83.3311 },
  { name: 'Gajuwaka', city: 'Visakhapatnam', lat: 17.6908, lng: 83.2104 },
  { name: 'Visakhapatnam', city: 'Visakhapatnam', lat: 17.6868, lng: 83.2185 },
  { name: 'Vizianagaram', city: 'Vizianagaram', lat: 18.1067, lng: 83.3956 },
  { name: 'Jubilee Hills', city: 'Hyderabad', lat: 17.4319, lng: 78.4074 },
  { name: 'Banjara Hills', city: 'Hyderabad', lat: 17.4156, lng: 78.4357 },
  { name: 'Hitec City', city: 'Hyderabad', lat: 17.4435, lng: 78.3772 },
  { name: 'Gachibowli', city: 'Hyderabad', lat: 17.4401, lng: 78.3489 },
  { name: 'Madhapur', city: 'Hyderabad', lat: 17.4483, lng: 78.3915 },
  { name: 'Kondapur', city: 'Hyderabad', lat: 17.4699, lng: 78.3578 },
  { name: 'Kukatpally', city: 'Hyderabad', lat: 17.4933, lng: 78.3995 },
  { name: 'Manikonda', city: 'Hyderabad', lat: 17.3994, lng: 78.3848 },
  { name: 'Financial District', city: 'Hyderabad', lat: 17.4152, lng: 78.3378 },
];

function approxDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function resolveHubFallback(lat: number, lng: number): { locality: string; city: string; label: string } {
  let closestHub = KNOWN_HUBS[0];
  let minKm = Infinity;
  for (const hub of KNOWN_HUBS) {
    const km = approxDistanceKm(lat, lng, hub.lat, hub.lng);
    if (km < minKm) {
      minKm = km;
      closestHub = hub;
    }
  }

  if (minKm <= 45) {
    const label =
      closestHub.name === closestHub.city
        ? closestHub.city
        : `${closestHub.name}, ${closestHub.city}`;
    return { locality: closestHub.name, city: closestHub.city, label };
  }

  const coordLabel = `${lat.toFixed(2)}, ${lng.toFixed(2)}`;
  return { locality: coordLabel, city: '', label: `GPS (${coordLabel})` };
}

/** Reverse-geocodes live coordinates into a readable locality/city name with a fast regional fallback. */
export async function reverseGeocodeCoords(
  lat: number,
  lng: number
): Promise<{ locality: string; city: string; label: string }> {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 3500) : null;

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&zoom=16`,
      {
        headers: { Accept: 'application/json' },
        ...(controller ? { signal: controller.signal } : {}),
      }
    );
    if (res.ok) {
      const data = await res.json();
      const addr = data?.address || {};
      const locality =
        addr.suburb ||
        addr.neighbourhood ||
        addr.residential ||
        addr.village ||
        addr.town ||
        addr.city_district ||
        addr.city ||
        addr.state_district ||
        '';
      const city = addr.city || addr.town || addr.state_district || addr.state || '';

      if (locality || city) {
        const cleanLocality = String(locality || city).trim();
        const cleanCity = String(city).trim();
        const label =
          cleanCity && cleanCity.toLowerCase() !== cleanLocality.toLowerCase()
            ? `${cleanLocality}, ${cleanCity}`
            : cleanLocality;
        return { locality: cleanLocality, city: cleanCity, label };
      }
    }
  } catch {
    // Network timeout or CORS issue -> use local hub fallback below
  } finally {
    if (timer) clearTimeout(timer);
  }

  return resolveHubFallback(lat, lng);
}

/** Detects the device's live GPS coordinates and resolves the place name in-page without opening any external tab. */
export async function detectLiveLocation(): Promise<LiveLocationResult> {
  if (Platform.OS !== 'web') {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        return {
          status: 'denied',
          errorMessage:
            'Location permission was denied. Please allow location access in your device settings.',
        };
      }
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const { latitude, longitude } = position.coords;
      const resolved = await reverseGeocodeCoords(latitude, longitude);
      return {
        status: 'success',
        coords: { latitude, longitude },
        label: resolved.label,
        locality: resolved.locality,
        city: resolved.city,
      };
    } catch (err: any) {
      return {
        status: 'error',
        errorMessage: err?.message || 'Unable to fetch current GPS location on this device.',
      };
    }
  }

  if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
    return {
      status: 'error',
      errorMessage: 'Geolocation is not supported by your browser or device environment.',
    };
  }

  return new Promise<LiveLocationResult>((resolve) => {
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;
        const resolved = await reverseGeocodeCoords(latitude, longitude);
        resolve({
          status: 'success',
          coords: { latitude, longitude },
          label: resolved.label,
          locality: resolved.locality,
          city: resolved.city,
        });
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          resolve({
            status: 'denied',
            errorMessage:
              'Location permission was denied. Please allow location access in your browser or device settings.',
          });
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          resolve({
            status: 'error',
            errorMessage:
              'GPS location information is currently unavailable. Please ensure location services are enabled.',
          });
        } else if (error.code === error.TIMEOUT) {
          resolve({
            status: 'error',
            errorMessage: 'The request to access your live location timed out. Please try again.',
          });
        } else {
          resolve({
            status: 'error',
            errorMessage: error.message || 'Unable to retrieve your live location. Please try again.',
          });
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  });
}
