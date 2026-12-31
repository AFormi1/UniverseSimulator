import type { BackgroundView } from './engine/background-view';
import { isValidPlace, loadPlace, type Place } from './engine/place';
import { REGION_LINKS } from './levels/registry';
import type { BackgroundViewId } from './levels/solar-system/background-views';

// The server gives out the same page at this address, see Program.cs.
const BACKGROUND_PATH = /\/dynamicBackground$/i;
const DEFAULT_REGION_ID = 'milky-way';
const VIEW_IDS: readonly BackgroundViewId[] = ['day-night', 'moon', 'planets'];

// either a region with its time running or a view of the present moment
export interface Background {
  readonly levelId: string;
  readonly regionId: string | null;
  readonly view: BackgroundView | null;
}

function findPlace(parameters: URLSearchParams): Place {
  const readDegrees = (name: string): number => Number(parameters.get(name) || NaN);
  const place = { latitudeDeg: readDegrees('lat'), longitudeDeg: readDegrees('lon') };
  return isValidPlace(place) ? place : loadPlace();
}

// What the page shows as a background, e.g. at /dynamicBackground?target=moon&info=on. Null for the normal page.
export async function loadBackground({ pathname, search }: Location): Promise<Background | null> {
  if (!BACKGROUND_PATH.test(pathname)) return null;
  const parameters = new URLSearchParams(search);
  const target = parameters.get('target');
  const viewId = VIEW_IDS.find((id) => id === target);
  if (viewId) {
    const { createBackgroundView } = await import('./levels/solar-system/background-views');
    const view = createBackgroundView(viewId, findPlace(parameters), parameters.get('info') === 'on');
    return { levelId: 'solar-system', regionId: null, view };
  }
  const { id, levelId } =
    REGION_LINKS.find((link) => link.id === target) ?? REGION_LINKS.find((link) => link.id === DEFAULT_REGION_ID)!;
  return { levelId, regionId: id, view: null };
}
