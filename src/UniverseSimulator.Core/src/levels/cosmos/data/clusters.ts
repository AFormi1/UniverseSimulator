import { LANIAKEA_CENTER, LANIAKEA_RADIUS } from './laniakea';
import type { CosmosTarget } from './galaxies';

export const LANIAKEA_ID = 'Laniakea';

type Cluster = Omit<CosmosTarget, 'look' | 'isDrawnElsewhere'> & { readonly regionId: string };

// The galaxies themselves come from the catalogue. The places fit its crowds, checked with the distances printed by
// scripts/prepare-cosmos-data.mjs.
const CLUSTERS: readonly Cluster[] = [
  {
    id: 'Virgo', regionId: 'virgo-supercluster', name: 'Virgo-Haufen', type: 'Galaxienhaufen', color: '#ffd9a6', galactic: [283.8, 74.5, 55e6], radius: 7.5e6,
    description:
      'Der nächste große Galaxienhaufen und die Mitte unseres Superhaufens. In ihm sitzt M87, deren Schwarzes Loch als erstes fotografiert wurde.',
    distanceText: 'rund 54 Mio. Lichtjahre',
    facts: [{ label: 'Galaxien', value: 'über 1 300' }],
  },
  {
    id: 'FornaxCluster', regionId: 'virgo-supercluster', name: 'Fornax-Haufen', type: 'Galaxienhaufen', color: '#ffd9a6', galactic: [236.7, -53.6, 64e6], radius: 5e6,
    description: 'Klein, aber dicht: der zweitnächste Galaxienhaufen nach Virgo.',
    distanceText: 'rund 62 Mio. Lichtjahre',
    facts: [{ label: 'Hellste Galaxie', value: 'NGC 1316' }],
  },
  {
    id: 'Centaurus', regionId: 'nearby-universe', name: 'Centaurus-Haufen', type: 'Galaxienhaufen', color: '#ffd9a6', galactic: [302.4, 21.6, 132e6], radius: 9e6,
    description: 'Er liegt in der Gegend des Großen Attraktors, zu der die Galaxien von Laniakea strömen, auch unsere. In unserer Rechnung laufen die Linien hier zusammen.',
    distanceText: 'rund 130 bis 170 Mio. Lichtjahre',
    facts: [{ label: 'Gehört zu', value: 'Laniakea' }],
  },
  {
    id: 'Hydra', regionId: 'nearby-universe', name: 'Hydra-Haufen', type: 'Galaxienhaufen', color: '#ffd9a6', galactic: [269.6, 26.5, 175e6], radius: 9e6,
    description: 'Seine beiden größten Galaxien stehen dicht nebeneinander in der Mitte.',
    distanceText: 'rund 175 Mio. Lichtjahre',
    facts: [{ label: 'Gehört zu', value: 'Laniakea' }],
  },
  {
    id: 'Norma', regionId: 'nearby-universe', name: 'Norma-Haufen', type: 'Galaxienhaufen', color: '#ffb27a', galactic: [325.3, -7.3, 198e6], radius: 12e6,
    description:
      'Der schwerste Haufen in der Gegend des Großen Attraktors. Lange war unklar, was dort so stark zieht, denn der Staub der Milchstraße verdeckt die Sicht.',
    distanceText: 'rund 200 bis 220 Mio. Lichtjahre',
    facts: [{ label: 'Gehört zu', value: 'Laniakea' }],
  },
  {
    id: 'Perseus', regionId: 'nearby-universe', name: 'Perseus-Haufen', type: 'Galaxienhaufen', color: '#ffd9a6', galactic: [150.6, -13.3, 221e6], radius: 12e6,
    description:
      'Einer der massereichsten Haufen in der Nähe, das helle Ende der langen Galaxienkette Perseus-Pisces. Sie gehört nicht mehr zu Laniakea.',
    distanceText: 'rund 220 bis 240 Mio. Lichtjahre',
    facts: [{ label: 'Gehört zu', value: 'Perseus-Pisces-Superhaufen' }],
  },
  {
    id: 'Coma', regionId: 'nearby-universe', name: 'Coma-Haufen', type: 'Galaxienhaufen', color: '#ffd9a6', galactic: [58.1, 88, 305e6], radius: 14e6,
    description:
      'An ihm bemerkte Fritz Zwicky 1933, dass sichtbare Sterne allein den Haufen nicht zusammenhalten können: der erste Hinweis auf Dunkle Materie.',
    distanceText: 'rund 300 bis 330 Mio. Lichtjahre',
    facts: [
      { label: 'Galaxien', value: 'über 1 000' },
      { label: 'Gehört zu', value: 'Coma-Superhaufen' },
    ],
  },
  {
    id: 'Hercules', regionId: 'nearby-universe', name: 'Herkules-Superhaufen', type: 'Superhaufen', color: '#ffd9a6', galactic: [30.5, 44.2, 466e6], radius: 40e6,
    description: 'Mehrere Haufen dicht beieinander, einer davon mit auffallend vielen Spiralgalaxien.',
    distanceText: 'rund 500 Mio. Lichtjahre',
    facts: [{ label: 'Bekannt für', value: 'viele Spiralgalaxien' }],
  },
  {
    id: 'Shapley', regionId: 'nearby-universe', name: 'Shapley-Superhaufen', type: 'Superhaufen', color: '#ffb27a', galactic: [311.9, 30.3, 630e6], radius: 50e6,
    description:
      'Die größte Ansammlung von Galaxien in unserer weiteren Umgebung. Neue Messungen deuten an, dass sogar Laniakea zu ihm gehören könnte.',
    distanceText: 'rund 650 Mio. Lichtjahre',
    facts: [{ label: 'Bekannt für', value: 'die größte Masse in der Nähe' }],
  },
];

// from the galaxies of the Sloan Digital Sky Survey, their places were checked against its crowds and gaps
const WEB_STRUCTURES: readonly Cluster[] = [
  {
    id: 'SloanWall', regionId: 'cosmic-web', name: 'Sloan Great Wall', type: 'Wand aus Galaxien', color: '#ffc98a', galactic: [279.4, 61.9, 999e6],
    radius: 500e6, closeUpRadii: 2.6,
    description:
      'Eine riesige Wand aus Galaxien, entdeckt 2003. Ihr Licht ist seit rund 1 Milliarde Jahren zu uns unterwegs. Sie ist eine der größten bekannten Strukturen.',
    distanceText: 'rund 1 Mrd. Lichtjahre',
    facts: [
      { label: 'Länge', value: 'rund 1,4 Mrd. Lichtjahre' },
      { label: 'Entdeckt', value: '2003' },
    ],
  },
  {
    id: 'CoronaBorealis', regionId: 'cosmic-web', name: 'Corona-Borealis-Superhaufen', type: 'Superhaufen', color: '#ffc98a',
    galactic: [46, 56.6, 970e6], radius: 80e6,
    description: 'Mehrere reiche Haufen, die so dicht beieinander liegen, dass sie eines Tages verschmelzen dürften.',
    distanceText: 'rund 1 Mrd. Lichtjahre',
    facts: [{ label: 'Sternbild', value: 'Nördliche Krone' }],
  },
  {
    id: 'UrsaMajorSupercluster', regionId: 'cosmic-web', name: 'Ursa-Major-Superhaufen', type: 'Superhaufen', color: '#ffc98a',
    galactic: [140.3, 60.4, 773e6], radius: 80e6,
    description: 'Eine große Ansammlung von Galaxienhaufen in Richtung des Großen Bären.',
    distanceText: 'rund 800 Mio. Lichtjahre',
    facts: [{ label: 'Sternbild', value: 'Großer Bär' }],
  },
  {
    id: 'BootesVoid', regionId: 'cosmic-web', name: 'Boötes-Leere', type: 'Leerraum', color: '#8f9bb8', galactic: [79.7, 59.9, 670e6],
    radius: 165e6, closeUpRadii: 4,
    description:
      'Ein riesiger, fast leerer Raum. Stünde die Milchstraße in seiner Mitte, hätten wir andere Galaxien erst in den 1960er-Jahren entdeckt.',
    distanceText: 'rund 700 Mio. Lichtjahre',
    facts: [
      { label: 'Durchmesser', value: 'rund 330 Mio. Lichtjahre' },
      { label: 'Entdeckt', value: '1981' },
    ],
  },
];

const LANIAKEA: Cluster = {
  id: LANIAKEA_ID, regionId: 'nearby-universe', name: 'Laniakea', type: 'Superhaufen', color: '#ffa85c', galactic: LANIAKEA_CENTER, radius: LANIAKEA_RADIUS,
  closeUpRadii: 3.2,
  description:
    'Unser Superhaufen, auf Hawaiisch „unermesslicher Himmel“. Seine Galaxien strömen zum Großen Attraktor, der Gegend um Centaurus- und Norma-Haufen, so wie Wasser in einem Tal zusammenfließt.',
  distanceText: 'wir gehören dazu, am Rand',
  facts: [
    { label: 'Durchmesser', value: 'rund 520 Mio. Lichtjahre' },
    { label: 'Galaxien', value: 'rund 100 000 große' },
    { label: 'Entdeckt', value: '2014' },
  ],
};

export const CLUSTER_TARGETS: readonly CosmosTarget[] = [...CLUSTERS, LANIAKEA, ...WEB_STRUCTURES].map((cluster) => ({
  ...cluster,
  look: 'elliptical',
  isDrawnElsewhere: true,
}));

const CLUSTER_IDS = new Set(CLUSTER_TARGETS.map(({ id }) => id));
export const isCluster = (id: string): boolean => CLUSTER_IDS.has(id);
