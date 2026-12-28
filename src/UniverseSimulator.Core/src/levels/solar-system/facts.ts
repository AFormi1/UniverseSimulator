import { Body, Elongation, SearchRelativeLongitude } from 'astronomy-engine';
import type { Vector3 } from 'three';
import type { Fact, TimeShortcut } from '../../engine/level';
import { formatDate, formatDuration, formatNumber } from '../../ui/format';
import { findState, type BodyState } from './body-state';
import { EARTH_ID, SUN_ID, type CelestialBody } from './data/bodies';
import { AU_KM, heliocentricPosition, LIGHT_SECONDS_PER_AU } from './ephemeris';
import { positionAt, type TrajectoryPoint } from './trajectory';

const HOUR_MS = 36e5;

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
