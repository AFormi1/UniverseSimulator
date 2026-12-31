const LOCALE = 'de-AT';

export const formatNumber = (value: number, digits = 0): string =>
  value.toLocaleString(LOCALE, { maximumFractionDigits: digits, minimumFractionDigits: digits });

const formatDegrees = (degrees: number, digits: number): string => `${formatNumber(Math.abs(degrees), digits)}°`;

export const formatCoordinates = (place: { latitudeDeg: number; longitudeDeg: number }, digits: number): string =>
  `${formatDegrees(place.latitudeDeg, digits)} ${place.latitudeDeg < 0 ? 'S' : 'N'}, ` +
  `${formatDegrees(place.longitudeDeg, digits)} ${place.longitudeDeg < 0 ? 'W' : 'O'}`;

export function formatDuration(totalSeconds: number): string {
  const seconds = Math.round(totalSeconds);
  if (seconds < 60) return `${seconds} s`;
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  return hours ? `${hours} h ${minutes} min` : `${minutes} min ${seconds % 60} s`;
}

const dateFormat = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short', year: 'numeric' });
const weekdayTimeFormat = new Intl.DateTimeFormat(LOCALE, { weekday: 'long', hour: '2-digit', minute: '2-digit' });

const timeFormat = new Intl.DateTimeFormat(LOCALE, { hour: '2-digit', minute: '2-digit' });

export const formatTime = (timeMs: number): string => timeFormat.format(timeMs);
export const formatDate = (timeMs: number): string => dateFormat.format(timeMs);
export const formatWeekdayTime = (timeMs: number): string => weekdayTimeFormat.format(timeMs);

// value format of a datetime-local input, in local time
export function toDateTimeInputValue(timeMs: number): string {
  const date = new Date(timeMs);
  const pad = (part: number): string => String(part).padStart(2, '0');
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}
