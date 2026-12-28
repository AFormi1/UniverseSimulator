import type { Region } from '../../../engine/level';
import { REGION_NAMES } from '../../shared/regions';

const CATALOG_NOTE =
  'Jeder Punkt ist eine gemessene Galaxie, viel zu groß gezeichnet (2MASS Redshift Survey, Huchra u. a. 2012). Die Entfernungen stammen aus der Rotverschiebung und, wo vorhanden, aus Cosmicflows-4 (Tully u. a. 2023). Die Tiefe der Haufen ist geschätzt. Hinter dem Band der Milchstraße fehlen Galaxien, weil Staub sie verdeckt, und weiter draußen sind nur die hellsten erfasst.';

// the radii are in scene units
export const LOCAL_GROUP_REGION: Region = {
  id: 'local-group',
  name: REGION_NAMES.localGroup,
  radius: 3000,
  // Andromeda behind the Milky Way to the right, so that it also fits on a narrow screen
  overviewAzimuth: 1.2,
  description:
    'Unsere Galaxiengruppe: zwei große Galaxien, Andromeda und die Milchstraße, eine mittlere und viele kleine. Die Schwerkraft hält sie zusammen.',
  facts: [
    { label: 'Durchmesser', value: 'rund 10 Mio. Lichtjahre' },
    { label: 'Bekannte Galaxien', value: 'über 100' },
    { label: 'Bis Andromeda', value: 'rund 2,5 Mio. Lichtjahre' },
  ],
  note:
    'Gemessen: Ort, Größe und Helligkeit der Zwerggalaxien (Local Volume Database, Pace 2025) sowie Lage und Neigung von Andromeda- und Dreiecksgalaxie. Blaue Punkte haben noch Gas für neue Sterne. Das Aussehen der Galaxien ist illustrativ.',
};

export const VIRGO_SUPERCLUSTER_REGION: Region = {
  id: 'virgo-supercluster',
  name: REGION_NAMES.virgoSupercluster,
  radius: 85000,
  description:
    'Unsere Lokale Gruppe ist nur eine von rund hundert Galaxiengruppen rund um den großen Virgo-Haufen. Wir sitzen am Rand.',
  facts: [
    { label: 'Durchmesser', value: 'rund 110 Mio. Lichtjahre' },
    { label: 'Mitte', value: 'Virgo-Haufen' },
    { label: 'Gehört zu', value: 'Laniakea' },
  ],
  note: CATALOG_NOTE,
};

export const NEARBY_UNIVERSE_REGION: Region = {
  id: 'nearby-universe',
  name: REGION_NAMES.nearbyUniverse,
  radius: 800000,
  description:
    'Galaxien sind nicht gleichmäßig verteilt: Sie sammeln sich in Haufen, Ketten und Wänden, dazwischen liegen große Leerräume. Orange ist Laniakea, unser Superhaufen.',
  facts: [
    { label: 'Gezeigt bis', value: 'rund 1 Mrd. Lichtjahre' },
    { label: 'Galaxien im Bild', value: 'rund 43 000' },
    { label: 'Laniakea', value: 'rund 520 Mio. Lichtjahre groß' },
  ],
  note: `${CATALOG_NOTE} Laniakea ist als Kugel vereinfacht (nach Tully u. a. 2014), wie weit es wirklich reicht, ist noch offen. Die Linien zeigen, wohin die Schwerkraft der erfassten Galaxien zieht. Sie sind von uns berechnet, ohne die Ausdehnung des Alls.`,
};

export const COSMIC_WEB_REGION: Region = {
  id: 'cosmic-web',
  name: REGION_NAMES.cosmicWeb,
  radius: 3e6,
  description:
    'So sieht das Universum im Großen aus: ein Netz aus Fäden und Wänden voller Galaxien, dazwischen riesige Leeren. Die Dunkle Materie hält es zusammen.',
  facts: [
    { label: 'Gezeigt bis', value: 'rund 3 Mrd. Lichtjahre' },
    { label: 'Galaxien im Bild', value: 'rund 300 000' },
    { label: 'Davon gemessen', value: 'rund 170 000' },
  ],
  note:
    'Blau bis gelb: gemessene Galaxien (Sloan Digital Sky Survey), eine gleichmäßige Auswahl aus rund 690 000. Violett: erfunden. SDSS hat nur rund ein Fünftel des Himmels so genau vermessen, der Rest ist mit gedrehten Kopien der echten Daten gefüllt. Entfernungen aus der Rotverschiebung, die Tiefe der Haufen ist geschätzt.',
};

export const OBSERVABLE_UNIVERSE_REGION: Region = {
  id: 'observable-universe',
  name: REGION_NAMES.observableUniverse,
  // more than the universe itself, so that the whole sphere fits between the controls
  radius: 72e6,
  description:
    'Alles, was wir überhaupt sehen können. Von weiter draußen hatte das Licht seit dem Urknall noch keine Zeit, uns zu erreichen. Wir sitzen nur in der Mitte, weil wir von hier aus schauen.',
  facts: [
    { label: 'Durchmesser heute', value: 'rund 93 Mrd. Lichtjahre' },
    { label: 'Alter', value: '13,8 Mrd. Jahre' },
    { label: 'Quasare im Bild', value: 'rund 220 000' },
    { label: 'Davon gemessen', value: 'rund 110 000' },
  ],
  note:
    'Blau bis orange: gemessene Quasare (Sloan Digital Sky Survey), eine Auswahl aus rund 740 000. Je oranger, desto länger war ihr Licht unterwegs. Violett: erfunden, gedrehte Kopien für den nicht vermessenen Himmel. Außen: Karte der Hintergrundstrahlung (ESA/Planck). Die Lücke dazwischen ist echt, dort sind kaum Objekte bekannt. Die Entfernungen gelten für heute, das Licht selbst war höchstens 13,8 Mrd. Jahre unterwegs.',
};

export const COSMOS_REGIONS: readonly Region[] = [
  LOCAL_GROUP_REGION,
  VIRGO_SUPERCLUSTER_REGION,
  NEARBY_UNIVERSE_REGION,
  COSMIC_WEB_REGION,
  OBSERVABLE_UNIVERSE_REGION,
];
