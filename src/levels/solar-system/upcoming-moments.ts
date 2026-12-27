import {
  Body,
  SearchGlobalSolarEclipse,
  SearchLunarEclipse,
  SearchMoonPhase,
  SearchRelativeLongitude,
} from 'astronomy-engine';
import type { Moment } from '../../engine/level';
import { BODIES, EARTH_ID } from './data/bodies';

const ECLIPSE_NAMES: Record<string, string> = {
  total: 'Totale',
  annular: 'Ringförmige',
  partial: 'Partielle',
  penumbral: 'Halbschatten-',
};

const OUTER_PLANETS = ['Mars', 'Jupiter', 'Saturn'];

export function findUpcomingMoments(timeMs: number): Moment[] {
  const start = new Date(timeMs);
  const moments: Moment[] = [];
  // a search fails near the end of the supported time range, the others still work
  const add = (search: () => { date: Date; title: string; targetId: string }): void => {
    try {
      const { date, title, targetId } = search();
      moments.push({ timeMs: date.getTime(), title, targetId });
    } catch {
      return;
    }
  };

  add(() => ({ date: SearchMoonPhase(180, start, 40)!.date, title: 'Vollmond', targetId: 'Moon' }));
  add(() => {
    const eclipse = SearchGlobalSolarEclipse(start);
    return { date: eclipse.peak.date, title: `${ECLIPSE_NAMES[eclipse.kind]} Sonnenfinsternis`, targetId: EARTH_ID };
  });
  add(() => {
    const eclipse = SearchLunarEclipse(start);
    const separator = String(eclipse.kind) === 'penumbral' ? '' : ' ';
    const title = `${ECLIPSE_NAMES[eclipse.kind]}${separator}Mondfinsternis`;
    return { date: eclipse.peak.date, title, targetId: 'Moon' };
  });
  for (const id of OUTER_PLANETS) {
    add(() => ({
      date: SearchRelativeLongitude(id as Body, 0, start).date,
      title: `${BODIES.find((body) => body.id === id)!.name} in Opposition`,
      targetId: id,
    }));
  }
  return moments.sort((a, b) => a.timeMs - b.timeMs);
}
