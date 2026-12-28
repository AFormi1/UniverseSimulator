import type { CosmosTarget } from './galaxies';

export const BACKGROUND_ID = 'BackgroundRadiation';
// in light-years, where the places are today that sent it
export const BACKGROUND_RADIUS = 45.3e9;

const UNIVERSE_REGION_ID = 'observable-universe';

// The places are printed by scripts/prepare-quasars.mjs. The radii only say how close the camera goes.
const OBJECTS: readonly Omit<CosmosTarget, 'look' | 'isDrawnElsewhere'>[] = [
  {
    id: '3C273', regionId: 'cosmic-web', name: '3C 273', type: 'Quasar', color: '#9fc0ff', galactic: [290, 64.4, 2.2e9], radius: 100e6,
    description:
      'Der hellste Quasar am Himmel, schon in größeren Hobbyfernrohren zu sehen. An ihm erkannte Maarten Schmidt 1963, wie weit weg Quasare sind.',
    distanceText: 'rund 2 Mrd. Lichtjahre',
    facts: [
      { label: 'Art', value: 'Quasar: Gas stürzt in ein riesiges Schwarzes Loch' },
      { label: 'Sternbild', value: 'Jungfrau' },
    ],
  },
  {
    id: 'TON618', regionId: UNIVERSE_REGION_ID, name: 'TON 618', type: 'Quasar', color: '#ffd0a0', galactic: [170.6, 83.4, 18.32e9], radius: 1.5e9, closeUpRadii: 26,
    description: 'Ein Quasar mit einem der schwersten bekannten Schwarzen Löcher. Unser ganzes Sonnensystem würde hineinpassen.',
    distanceText: 'heute rund 18 Mrd. Lichtjahre',
    facts: [
      { label: 'Schwarzes Loch', value: 'geschätzt 40 bis 66 Mrd. Sonnen' },
      { label: 'Licht unterwegs seit', value: 'fast 11 Mrd. Jahren' },
    ],
  },
  {
    id: 'J0313', regionId: UNIVERSE_REGION_ID, name: 'Quasar J0313−1806', type: 'Quasar', color: '#ffb070', galactic: [205.1, -56.1, 29.45e9], radius: 2e9, closeUpRadii: 22,
    description:
      'Einer der fernsten bekannten Quasare. Sein Schwarzes Loch war schon riesig, als das Universum erst 670 Mio. Jahre alt war. Wie es so schnell wachsen konnte, ist ein Rätsel.',
    distanceText: 'heute rund 29 Mrd. Lichtjahre',
    facts: [
      { label: 'Schwarzes Loch', value: 'rund 1,6 Mrd. Sonnen' },
      { label: 'Licht unterwegs seit', value: 'rund 13,1 Mrd. Jahren' },
    ],
  },
  {
    id: 'MoMz14', regionId: UNIVERSE_REGION_ID, name: 'Galaxie MoM-z14', type: 'Galaxie', color: '#ff9a70', galactic: [236.7, 42.1, 33.88e9], radius: 2e9, closeUpRadii: 22,
    description:
      'Die fernste Galaxie, deren Entfernung bestätigt ist (Stand Anfang 2026). Das Webb-Teleskop zeigt sie so, wie sie 280 Mio. Jahre nach dem Urknall war.',
    distanceText: 'heute rund 34 Mrd. Lichtjahre',
    facts: [
      { label: 'Licht unterwegs seit', value: 'rund 13,5 Mrd. Jahren' },
      { label: 'Entdeckt', value: '2025' },
    ],
  },
  {
    id: BACKGROUND_ID, regionId: UNIVERSE_REGION_ID, name: 'Hintergrundstrahlung', type: 'Strahlung', color: '#ffb35c', galactic: [0, 0, 0],
    radius: BACKGROUND_RADIUS, closeUpRadii: 3.7,
    description:
      'Das älteste Licht, das es gibt: das Nachglühen des Urknalls. Es kommt von überall her. Die Flecken sind winzige Unterschiede, aus denen später Galaxien wurden. „Von hier aus umsehen“ zeigt sie so, wie wir sie am Himmel sehen würden.',
    distanceText: 'rundum, heute rund 45 Mrd. Lichtjahre',
    facts: [
      { label: 'Entstanden', value: '380 000 Jahre nach dem Urknall' },
      { label: 'Temperatur heute', value: '−270 °C' },
      { label: 'Unterschied der Flecken', value: 'rund 0,00002 °C' },
    ],
  },
];

export const DISTANT_OBJECTS: readonly CosmosTarget[] = OBJECTS.map((object) => ({
  ...object,
  look: 'elliptical',
  isDrawnElsewhere: true,
}));

const DISTANT_IDS = new Set(DISTANT_OBJECTS.map(({ id }) => id));
export const isDistantObject = (id: string): boolean => DISTANT_IDS.has(id);
