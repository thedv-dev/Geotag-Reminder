export const DEFAULT_RADIUS = 200; // meters
export const CHECK_INTERVAL = 10000; // 10 seconds
export const MIN_DISTANCE_CHANGE = 10; // meters to trigger update

// Using OpenStreetMap nominatim for geocoding (free, no key required for demo)
export const NOMINATIM_BASE_URL = 'https://nominatim.openstreetmap.org/search';

// Local storage keys
export const STORAGE_KEYS = {
  REMINDERS: 'geomind_reminders_v1',
  SETTINGS: 'geomind_settings_v1',
};
