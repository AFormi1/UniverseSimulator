import { REAL_TIME, YEAR_SECONDS } from '../../engine/clock';
import type { Timeline } from '../../engine/level';
import { formatNumber } from '../../ui/format';

const MILLION_YEARS_MS = YEAR_SECONDS * 1e3 * 1e6;
const SUN_ORBIT_MILLION_YEARS = 230;
const TODAY_MS = Date.now();

const yearsRate = (label: string, millionYears: number) => ({
  label,
  secondsPerSecond: millionYears * 1e6 * YEAR_SECONDS,
});

const inMillionYears = (millionYears: number): number => TODAY_MS + millionYears * MILLION_YEARS_MS;
const millionYearsFromToday = (timeMs: number): number => (timeMs - TODAY_MS) / MILLION_YEARS_MS;

// how many times the Sun has gone round the centre since today
export const sunOrbits = (timeMs: number): number => millionYearsFromToday(timeMs) / SUN_ORBIT_MILLION_YEARS;

function describe(timeMs: number): { title: string; detail: string } {
  const millionYears = millionYearsFromToday(timeMs);
  const amount = Math.abs(millionYears);
  if (amount < 0.05) return { title: 'Heute', detail: 'So steht die Galaxie jetzt' };
  const number = formatNumber(amount, amount < 10 ? 1 : 0);
  return {
    title: `${millionYears < 0 ? 'vor' : 'in'} ${number} Mio. Jahren`,
    detail: `${formatNumber(Math.abs(sunOrbits(timeMs)), 2)} Umläufe der Sonne`,
  };
}

export const GALAXY_TIMELINE: Timeline = {
  range: { minMs: inMillionYears(-1000), maxMs: inMillionYears(1000) },
  rates: [
    REAL_TIME,
    yearsRate('100 000 Jahre', 0.1),
    yearsRate('1 Mio. Jahre', 1),
    yearsRate('3 Mio. Jahre', 3),
    yearsRate('10 Mio. Jahre', 10),
    yearsRate('30 Mio. Jahre', 30),
  ],
  initialRateIndex: 3,
  hasCalendar: false,
  moments: [
    { timeMs: inMillionYears(-539), title: 'In den Meeren der Erde entstehen fast alle Tiergruppen', targetId: '' },
    { timeMs: inMillionYears(-230), title: 'Die ersten Dinosaurier, eine Runde der Sonne vor heute', targetId: '' },
    { timeMs: inMillionYears(-66), title: 'Ein Asteroid beendet die Zeit der Dinosaurier', targetId: '' },
    { timeMs: inMillionYears(230), title: 'Die Sonne ist einmal herum', targetId: '' },
    { timeMs: inMillionYears(250), title: 'Die Kontinente der Erde sind vermutlich wieder vereint', targetId: '' },
  ],
  note:
    'Vereinfacht: Die Galaxie dreht sich hier als Ganzes, einmal in 230 Mio. Jahren. In Wirklichkeit sind die Sterne innen schneller herum als außen, Kugelsternhaufen haben eigene Bahnen, und Nebel leben nur wenige Mio. Jahre. Die anderen Galaxien stehen hier still, auch Andromeda, die uns in Wirklichkeit näher kommt.',
  describe,
  findUpcomingMoments: () => [],
};
