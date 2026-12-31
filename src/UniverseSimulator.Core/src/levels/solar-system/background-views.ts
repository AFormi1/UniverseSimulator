import { Body, Illumination, MoonPhase, Observer, SearchRiseSet } from 'astronomy-engine';
import type { BackgroundTarget, BackgroundView } from '../../engine/background-view';
import type { Place } from '../../engine/place';
import { formatDate, formatNumber, formatTime, formatWeekdayTime } from '../../ui/format';
import { EARTH_ID } from './data/bodies';
import { SATELLITES } from './data/satellites';
import { horizonFrame } from './horizon-frame';

export type BackgroundViewId = 'earth' | 'planets';

interface ViewContent {
  readonly target: BackgroundTarget | null;
  describe(timeMs: number): readonly string[];
}

// how far from a quarter, in degrees, the Moon still has its name, about half a day
const QUARTER_TOLERANCE_DEG = 6;
const QUARTER_NAMES = ['Neumond', 'Erstes Viertel', 'Vollmond', 'Letztes Viertel'];
const NAMES_BETWEEN = ['Zunehmende Sichel', 'Zunehmender Mond', 'Abnehmender Mond', 'Abnehmende Sichel'];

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

function describePhase(timeMs: number): string {
  const date = new Date(timeMs);
  const litPercent = Illumination(Body.Moon, date).phase_fraction * 100;
  return `${phaseName(MoonPhase(date))}, ${formatNumber(litPercent)} % beleuchtet`;
}

const VIEW_CREATORS: Record<BackgroundViewId, (place: Place, satelliteIds: readonly string[]) => ViewContent> = {
  earth: (place, satelliteIds) => ({
    target: { id: EARTH_ID, companionIds: satelliteIds, frameAt: (timeMs) => horizonFrame(place, timeMs) },
    describe: (timeMs) => [
      describeNow(timeMs),
      `Sonne: ${describeRiseAndSet(Body.Sun, place, timeMs)}`,
      `Mond: ${describeRiseAndSet(Body.Moon, place, timeMs)}`,
      describePhase(timeMs),
    ],
  }),
  planets: () => ({ target: null, describe: (timeMs) => [describeNow(timeMs)] }),
};

// every satellite has a switch with its name
export function createBackgroundView(
  id: BackgroundViewId,
  place: Place,
  isSwitchedOn: (name: string) => boolean,
): BackgroundView {
  const satelliteIds = SATELLITES.map((satellite) => satellite.id).filter((name) => isSwitchedOn(name.toLowerCase()));
  return { ...VIEW_CREATORS[id](place, satelliteIds), isInfoShown: isSwitchedOn('info') };
}
