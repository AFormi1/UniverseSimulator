import type { ShipInstruments } from '../engine/ship-mode';
import { formatNumber } from './format';

const LIGHT_SPEED_KMH = 1079252848.8;
const AU_KM = 149597870.7;
const UNITS = [[1e12, 'Bio. '], [1e9, 'Mrd. '], [1e6, 'Mio. ']] as const;

// three digits are enough, more would only flicker
function formatLarge(value: number): string {
  const [size, name] = UNITS.find(([threshold]) => value >= threshold) ?? [1, ''];
  const scaled = value / size;
  if (size === 1) return formatNumber(value < 1000 ? Math.round(value) : Number(value.toPrecision(3)));
  return `${formatNumber(scaled, scaled < 10 ? 2 : scaled < 100 ? 1 : 0)} ${name}`;
}

export const formatSpeed = (speedKmh: number): string => `${formatLarge(speedKmh)}${speedKmh < 1e6 ? ' ' : ''}km/h`;

export function formatLightSpeed(speedKmh: number): string {
  const share = speedKmh / LIGHT_SPEED_KMH;
  if (share < 0.01) return '';
  return share < 1 ? `${formatNumber(share * 100)} % Lichttempo` : `${formatNumber(share, share < 10 ? 1 : 0)} × Licht`;
}

export const formatPlace = ({ placeName, isPlaceMarked }: ShipInstruments): string =>
  isPlaceMarked ? `Ziel ${placeName}` : placeName;

export function formatDistance(distanceKm: number): string {
  if (distanceKm < 1) return `${formatNumber(distanceKm * 1000)} m`;
  if (distanceKm < 100) return `${formatNumber(distanceKm, 1)} km`;
  if (distanceKm > AU_KM / 2) return `${formatNumber(distanceKm / AU_KM, 2)} AE`;
  return `${formatLarge(distanceKm)}${distanceKm < 1e6 ? ' ' : ''}km`;
}
