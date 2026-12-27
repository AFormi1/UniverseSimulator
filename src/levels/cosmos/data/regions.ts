import type { Region } from '../../../engine/level';
import { REGION_NAMES } from '../../shared/regions';

export const LOCAL_GROUP_REGION: Region = {
  id: 'local-group',
  name: REGION_NAMES.localGroup,
  // in scene units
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
