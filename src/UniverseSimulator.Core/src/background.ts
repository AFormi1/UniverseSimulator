import type { RegionLink } from './engine/level';
import { REGION_LINKS } from './levels/registry';

// The server gives out the same page at this address, see Program.cs.
const BACKGROUND_PATH = /\/dynamicBackground$/i;
const DEFAULT_REGION_ID = 'milky-way';

// What the page shows as a moving background, e.g. at /dynamicBackground?target=solar-system. Null for the normal page.
export function findBackgroundRegion({ pathname, search }: Location): RegionLink | null {
  if (!BACKGROUND_PATH.test(pathname)) return null;
  const findRegion = (id: string | null) => REGION_LINKS.find((link) => link.id === id);
  return findRegion(new URLSearchParams(search).get('target')) ?? findRegion(DEFAULT_REGION_ID) ?? null;
}
