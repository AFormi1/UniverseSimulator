import type { Fact, FocusTarget, Moment, Region } from '../../engine/level';
import { REGION_NAMES } from '../shared/regions';

export interface Member extends FocusTarget {
  // of the drawn glow, far larger than the real size
  readonly glowRadiusAu: number;
  // camera distance up to which the name is shown
  readonly maxLabelDistanceAu: number;
  readonly facts: readonly Fact[];
}

export const STAR_A: Member = {
  id: 'AlphaCenA', name: 'Alpha Centauri A', type: 'Stern', color: '#ffe3a3', glowRadiusAu: 1.3, maxLabelDistanceAu: 900,
  description:
    'Der größere der beiden Sterne, der Sonne sehr ähnlich. 2025 meldete das Webb-Teleskop einen möglichen Planeten, bestätigt ist er nicht.',
  facts: [
    { label: 'Durchmesser', value: '1,2 Sonnen' },
    { label: 'Masse', value: '1,08 Sonnen' },
    { label: 'Leuchtkraft', value: '1,5 Sonnen' },
    { label: 'Oberfläche', value: 'rund 5 500 °C' },
  ],
};

export const STAR_B: Member = {
  id: 'AlphaCenB', name: 'Alpha Centauri B', type: 'Stern', color: '#ffc07a', glowRadiusAu: 1, maxLabelDistanceAu: 900,
  description: 'Etwas kleiner, kühler und orangefarbener als die Sonne. Er und A umkreisen einander in 80 Jahren.',
  facts: [
    { label: 'Durchmesser', value: '0,86 Sonnen' },
    { label: 'Masse', value: '0,91 Sonnen' },
    { label: 'Leuchtkraft', value: '0,5 Sonnen' },
    { label: 'Oberfläche', value: 'rund 4 900 °C' },
  ],
};

export const PROXIMA: Member = {
  id: 'Proxima', name: 'Proxima Centauri', type: 'Stern (Roter Zwerg)', color: '#ff8a5c', glowRadiusAu: 0.02, maxLabelDistanceAu: Infinity,
  description:
    'Der nächste Stern nach der Sonne, ein Roter Zwerg. Zwei Planeten sind bestätigt. Für eine Runde um A und B braucht er rund 550 000 Jahre.',
  facts: [
    { label: 'Entfernung von uns', value: '4,24 Lichtjahre' },
    { label: 'Bis zu A und B', value: 'rund 13 000 AE' },
    { label: 'Masse', value: '0,12 Sonnen' },
    { label: 'Oberfläche', value: 'rund 2 600 °C' },
  ],
};

export const PLANET: Member = {
  id: 'ProximaB', name: 'Proxima b', type: 'Planet', color: '#8fb7d9', glowRadiusAu: 0.003, maxLabelDistanceAu: 1.5,
  description:
    'Der nächste bekannte Planet außerhalb des Sonnensystems. Flüssiges Wasser wäre möglich. Wie er aussieht, weiß niemand.',
  facts: [
    { label: 'Ein Jahr dauert', value: '11,2 Tage' },
    { label: 'Masse', value: 'mindestens 1,06 Erden' },
    { label: 'Abstand zu Proxima', value: '0,05 AE' },
    { label: 'Entdeckt', value: '2016' },
  ],
};

export const MEMBERS: readonly Member[] = [STAR_A, STAR_B, PROXIMA, PLANET];

export const ALPHA_CENTAURI_REGION: Omit<Region, 'radius'> = {
  id: 'alpha-centauri',
  name: REGION_NAMES.alphaCentauri,
  description: 'Unsere Nachbarn: zwei sonnenähnliche Sterne, die einander umkreisen, und weit draußen Proxima.',
  facts: [
    { label: 'Entfernung von uns', value: '4,2 bis 4,4 Lichtjahre' },
    { label: 'Umlauf von A und B', value: '80 Jahre' },
    { label: 'Alter', value: 'rund 5 Mrd. Jahre' },
    { label: 'Bestätigte Planeten', value: '2 bei Proxima' },
  ],
  note:
    'Gemessen: Bahn von A und B (Akeson u. a. 2021) und Ort von Proxima (Kervella u. a. 2017). Größe und Aussehen sind illustrativ, ebenso die Lage der Planetenbahn.',
};

export const HISTORIC_MOMENTS: readonly Moment[] = [
  { timeMs: Date.UTC(1915, 9, 1), title: 'Robert Innes entdeckt Proxima Centauri', targetId: PROXIMA.id },
  { timeMs: Date.UTC(2016, 7, 24), title: 'Der Planet Proxima b wird bekannt gegeben', targetId: PLANET.id },
];
