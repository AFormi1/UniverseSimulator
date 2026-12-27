// a point on the surface of a body, east and north are positive
export interface Place {
  readonly latitudeDeg: number;
  readonly longitudeDeg: number;
}

const STORAGE_KEY = 'place';

// largest cities of the most common time zones
const TIME_ZONE_PLACES: Record<string, [latitudeDeg: number, longitudeDeg: number]> = {
  'Europe/Vienna': [48.21, 16.37],
  'Europe/Berlin': [52.52, 13.4],
  'Europe/Zurich': [47.38, 8.54],
  'Europe/Rome': [41.9, 12.5],
  'Europe/Paris': [48.86, 2.35],
  'Europe/Madrid': [40.42, -3.7],
  'Europe/London': [51.51, -0.13],
  'Europe/Amsterdam': [52.37, 4.9],
  'Europe/Prague': [50.08, 14.44],
  'Europe/Budapest': [47.5, 19.04],
  'Europe/Warsaw': [52.23, 21.01],
  'Europe/Stockholm': [59.33, 18.07],
  'Europe/Athens': [37.98, 23.73],
  'Europe/Istanbul': [41.01, 28.98],
  'America/New_York': [40.71, -74.01],
  'America/Chicago': [41.88, -87.63],
  'America/Denver': [39.74, -104.99],
  'America/Los_Angeles': [34.05, -118.24],
  'America/Sao_Paulo': [-23.55, -46.63],
  'Africa/Johannesburg': [-26.2, 28.05],
  'Asia/Dubai': [25.2, 55.27],
  'Asia/Kolkata': [28.61, 77.21],
  'Asia/Shanghai': [31.23, 121.47],
  'Asia/Tokyo': [35.68, 139.69],
  'Australia/Sydney': [-33.87, 151.21],
};
// for all other time zones, together with the longitude that fits the clock
const FALLBACK_LATITUDE_DEG = 45;

export const isValidPlace = ({ latitudeDeg, longitudeDeg }: Place): boolean =>
  Math.abs(latitudeDeg) <= 90 && Math.abs(longitudeDeg) <= 180;

function guessPlace(): Place {
  const known = TIME_ZONE_PLACES[Intl.DateTimeFormat().resolvedOptions().timeZone];
  if (known) return { latitudeDeg: known[0], longitudeDeg: known[1] };
  const winterOffsetMinutes = new Date(2000, 0, 1).getTimezoneOffset();
  return {
    latitudeDeg: FALLBACK_LATITUDE_DEG,
    longitudeDeg: Math.max(-180, Math.min(180, -winterOffsetMinutes / 4)),
  };
}

// the saved place of the user or a guess, it never leaves the browser
export function loadPlace(): Place {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Place | null;
    if (saved && isValidPlace(saved)) return saved;
  } catch {
    // storage is blocked or holds something else
  }
  return guessPlace();
}

export function savePlace(place: Place): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(place));
  } catch {
    // without storage the place is only kept until the page is closed
  }
}
