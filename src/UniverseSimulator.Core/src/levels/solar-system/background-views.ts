import { Body, GeoMoon, Illumination, MoonPhase, Observer, SearchMoonPhase, SearchRiseSet } from 'astronomy-engine';
import { Matrix4, Quaternion, Vector3 } from 'three';
import type { BackgroundTarget, BackgroundView } from '../../engine/background-view';
import type { Place } from '../../engine/place';
import { formatDate, formatNumber, formatTime, formatWeekdayTime } from '../../ui/format';
import { EARTH_ID } from './data/bodies';
import { toEcliptic } from './ephemeris';
import { horizonFrame } from './horizon-frame';

export type BackgroundViewId = 'day-night' | 'moon' | 'planets';

interface ViewContent {
  readonly target: BackgroundTarget | null;
  describe(timeMs: number): readonly string[];
}

// how far from a quarter, in degrees, the Moon still has its name, about half a day
const QUARTER_TOLERANCE_DEG = 6;
const QUARTER_NAMES = ['Neumond', 'Erstes Viertel', 'Vollmond', 'Letztes Viertel'];
const NAMES_BETWEEN = ['Zunehmende Sichel', 'Zunehmender Mond', 'Abnehmender Mond', 'Abnehmende Sichel'];
// longer than from one new moon to the next
const PHASE_SEARCH_DAYS = 40;

function phaseName(phaseDeg: number): string {
  const nearestQuarter = Math.round(phaseDeg / 90);
  if (Math.abs(phaseDeg - nearestQuarter * 90) < QUARTER_TOLERANCE_DEG) return QUARTER_NAMES[nearestQuarter % 4];
  return NAMES_BETWEEN[Math.floor(phaseDeg / 90) % 4];
}

const describeNow = (timeMs: number): string => `${formatWeekdayTime(timeMs)} · ${formatDate(timeMs)}`;

// on the current day, it may be missing there
function describeRiseAndSet(body: Body, place: Place, timeMs: number): string {
  const dayStart = new Date(timeMs);
  dayStart.setHours(0, 0, 0, 0);
  const observer = new Observer(place.latitudeDeg, place.longitudeDeg, 0);
  const describeEvent = (direction: 1 | -1): string => {
    const event = SearchRiseSet(body, observer, direction, dayStart, 1);
    return event ? formatTime(event.date.getTime()) : '–';
  };
  return `Aufgang ${describeEvent(1)} · Untergang ${describeEvent(-1)}`;
}

function describeNextPhases(timeMs: number): string[] {
  return [0, 180]
    .map((phaseDeg) => ({
      name: phaseName(phaseDeg),
      date: SearchMoonPhase(phaseDeg, new Date(timeMs), PHASE_SEARCH_DAYS)!.date.getTime(),
    }))
    .sort((a, b) => a.date - b.date)
    .map(({ name, date }) => `${name} ${formatDate(date)}`);
}

// seen from the Earth, with the pole up that is above the horizon of the place
function moonFrame({ latitudeDeg }: Place, timeMs: number): Quaternion {
  const toEarth = toEcliptic(GeoMoon(new Date(timeMs))).negate().normalize();
  const down = toEcliptic({ x: 0, y: 0, z: latitudeDeg < 0 ? 1 : -1 });
  down.addScaledVector(toEarth, -down.dot(toEarth)).normalize();
  const right = new Vector3().crossVectors(toEarth, down);
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(right, toEarth, down));
}

const VIEW_CREATORS: Record<BackgroundViewId, (place: Place) => ViewContent> = {
  'day-night': (place) => ({
    target: { id: EARTH_ID, hasPlaceMark: true, frameAt: (timeMs) => horizonFrame(place, timeMs) },
    describe: (timeMs) => [describeNow(timeMs), `Sonne: ${describeRiseAndSet(Body.Sun, place, timeMs)}`],
  }),
  moon: (place) => ({
    target: { id: 'Moon', hasPlaceMark: false, frameAt: (timeMs) => moonFrame(place, timeMs) },
    describe(timeMs) {
      const date = new Date(timeMs);
      const litPercent = Illumination(Body.Moon, date).phase_fraction * 100;
      return [
        `${phaseName(MoonPhase(date))}, ${formatNumber(litPercent)} % beleuchtet`,
        describeRiseAndSet(Body.Moon, place, timeMs),
        describeNextPhases(timeMs).join(' · '),
      ];
    },
  }),
  planets: () => ({ target: null, describe: (timeMs) => [describeNow(timeMs)] }),
};

export const createBackgroundView = (id: BackgroundViewId, place: Place, isInfoShown: boolean): BackgroundView => ({
  ...VIEW_CREATORS[id](place),
  isInfoShown,
});
