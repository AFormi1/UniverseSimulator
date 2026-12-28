import { Body, Elongation, SearchRelativeLongitude } from 'astronomy-engine';
import type { Vector3 } from 'three';
import type { Fact, TimeShortcut } from '../../engine/level';
import { DAY_MS } from '../../engine/math';
import { formatCoordinates, formatDate, formatDuration, formatNumber } from '../../ui/format';
import { findState, type BodyState } from './body-state';
import { EARTH_ID, SUN_ID, type CelestialBody } from './data/bodies';
import { isInOrbit, type Satellite } from './data/satellites';
import type { Site } from './data/sites';
import { AU_KM, heliocentricPosition, LIGHT_SECONDS_PER_AU } from './ephemeris';
import { positionAt, type TrajectoryPoint } from './trajectory';

const HOUR_MS = 36e5;
const EARTH_RADIUS_KM = 6371;

const formatDistance = (au: number): string => {
  if (au < 0.02) return `${formatNumber(au * AU_KM)} km`;
  if (au < 1) return `${formatNumber((au * AU_KM) / 1e6, 1)} Mio. km`;
  return `${formatNumber(au, 2)} AE`;
};

const isPlanetSeenFromEarth = (body: CelestialBody): boolean => body.orbit.source === 'planet' && body.id !== EARTH_ID;

const speedBetween = (from: Vector3, to: Vector3, seconds: number): string =>
  `${formatNumber((to.distanceTo(from) * AU_KM) / seconds, 1)} km/s`;

const speedOfBody = (body: CelestialBody, timeMs: number): string =>
  speedBetween(heliocentricPosition(body, timeMs - HOUR_MS), heliocentricPosition(body, timeMs + HOUR_MS), 7200);

const describeDistanceToEarth = (distanceAu: number): Fact[] => [
  { label: 'Abstand zur Erde', value: formatDistance(distanceAu) },
  { label: 'Licht zur Erde', value: formatDuration(distanceAu * LIGHT_SECONDS_PER_AU) },
];

function visibilityFromEarth(body: CelestialBody, timeMs: number): string {
  const { elongation, visibility } = Elongation(body.id as Body, new Date(timeMs));
  if (elongation < 12) return 'zu nah an der Sonne';
  if (elongation > 150) return 'fast die ganze Nacht';
  return visibility === 'evening' ? 'abends sichtbar' : 'morgens sichtbar';
}

export function describeBody(states: ReadonlyMap<string, BodyState>, id: string, timeMs: number): Fact[] {
  const { body, au } = findState(states, id);
  const earth = findState(states, EARTH_ID);
  const facts: Fact[] = [];
  const add = (label: string, value: string): void => void facts.push({ label, value });

  if (body.parentId) {
    const parent = findState(states, body.parentId);
    add(`Abstand zu ${parent.body.name}`, formatDistance(au.distanceTo(parent.au)));
  } else if (body.id !== SUN_ID) {
    add('Abstand zur Sonne', formatDistance(au.length()));
  }
  if (body.id !== EARTH_ID && body.orbit.source !== 'earth-moon') {
    facts.push(...describeDistanceToEarth(au.distanceTo(earth.au)));
  }
  if (body.periodDays) add('Tempo', speedOfBody(body, timeMs));
  if (body.id === EARTH_ID) add('Umlauf', '365,26 Tage');
  if (isPlanetSeenFromEarth(body)) add('Von der Erde', visibilityFromEarth(body, timeMs));
  add('Durchmesser', `${formatNumber(body.radiusKm * 2)} km`);
  return facts;
}

export function describeProbe(path: readonly TrajectoryPoint[], earthAu: Vector3, timeMs: number): Fact[] {
  const au = positionAt(path, timeMs);
  return [
    { label: 'Abstand zur Sonne', value: formatDistance(au.length()) },
    ...describeDistanceToEarth(au.distanceTo(earthAu)),
    { label: 'Tempo um die Sonne', value: speedBetween(au, positionAt(path, timeMs + HOUR_MS), 3600) },
  ];
}

export function describeSatellite(satellite: Satellite, timeMs: number): Fact[] {
  const { orbit, sizeText, launchMs, endMs } = satellite;
  const launch = { label: 'Start', value: formatDate(launchMs) };
  if (!isInOrbit(satellite, timeMs)) {
    return [{ label: 'Zu dieser Zeit', value: timeMs < launchMs ? 'noch nicht im All' : 'nicht mehr im All' }, launch];
  }
  const periodSeconds = (orbit.periodDays * DAY_MS) / 1e3;
  return [
    { label: 'Höhe', value: `rund ${formatNumber(Math.round((orbit.radiusKm - EARTH_RADIUS_KM) / 10) * 10)} km` },
    { label: 'Tempo', value: `${formatNumber((2 * Math.PI * orbit.radiusKm) / periodSeconds, 1)} km/s` },
    { label: 'Einmal um die Erde', value: `${formatNumber(periodSeconds / 60)} min` },
    { label: 'Größe', value: sizeText },
    launch,
    { label: 'Ende (erwartet)', value: `um ${new Date(endMs).getUTCFullYear()}` },
  ];
}

// leads to a time at which a satellite can be seen
export const launchShortcut = (satellite: Satellite, timeMs: number): TimeShortcut | null =>
  isInOrbit(satellite, timeMs)
    ? null
    : { label: `Zum Start am ${formatDate(satellite.launchMs)}`, timeMs: satellite.launchMs };

export const describeSite = ({ landingMs, facts, ...place }: Site, timeMs: number): Fact[] => [
  ...(timeMs < landingMs ? [{ label: 'Zu dieser Zeit', value: 'noch nicht gelandet' }] : []),
  { label: 'Landung', value: formatDate(landingMs) },
  { label: 'Koordinaten', value: formatCoordinates(place, 2) },
  ...facts,
];

export const landingShortcut = ({ landingMs }: Site, timeMs: number): TimeShortcut | null =>
  timeMs < landingMs ? { label: `Zur Landung am ${formatDate(landingMs)}`, timeMs: landingMs } : null;

// the search is expensive, so its result is kept until the time leaves its range
export function createClosestApproachFinder(
  lastTimeMs: number,
): (body: CelestialBody, timeMs: number) => TimeShortcut | null {
  let cache: { id: string; fromMs: number; toMs: number; shortcut: TimeShortcut | null } | undefined;

  return (body, timeMs) => {
    if (!isPlanetSeenFromEarth(body)) return null;
    if (!cache || cache.id !== body.id || timeMs > cache.toMs || timeMs < cache.fromMs) {
      try {
        const approachMs = SearchRelativeLongitude(body.id as Body, 0, new Date(timeMs)).date.getTime();
        const label = `Nächste Erdnähe: um den ${formatDate(approachMs)}`;
        cache = { id: body.id, fromMs: timeMs, toMs: approachMs, shortcut: { label, timeMs: approachMs } };
      } catch {
        cache = { id: body.id, fromMs: timeMs, toMs: lastTimeMs, shortcut: null };
      }
    }
    return cache.shortcut;
  };
}
