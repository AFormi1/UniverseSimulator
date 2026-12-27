import type { Region } from '../../../engine/level';
import { MILKY_WAY_FACTS, REGION_NAMES } from '../../shared/regions';

export const MILKY_WAY_REGION: Region = {
  id: 'milky-way',
  name: REGION_NAMES.milkyWay,
  // in scene units
  radius: 52,
  description: 'Unsere Heimatgalaxie von außen. Die Sonne ist einer von Milliarden Sternen, weit draußen in einem Seitenarm.',
  facts: MILKY_WAY_FACTS,
  note:
    'Gemessen: Verlauf der Arme (Reid u. a. 2019, auf der fernen Seite geschätzt), 4 004 offene Sternhaufen (Hunt & Reffert 2023, Gaia DR3), 157 Kugelsternhaufen (Harris 1996, Ausgabe 2010) und 8 715 Sterne rund um die Sonne (HYG 4.4, astronexus.com, CC BY-SA 4.0, Auswahl). Alles andere ist illustrativ.',
};
