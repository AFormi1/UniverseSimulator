import type { Fact, FocusTarget } from '../../../engine/level';

export const SUN_ID = 'Sonne';
export const CENTER_ID = 'SgrA';
export const ALPHA_CENTAURI_ID = 'AlphaCen';

// how a landmark is drawn, the numbers are used in landmark.frag.glsl
export const LANDMARK_LOOKS = {
  star: 0,
  nebula: 1,
  'open-cluster': 2,
  'globular-cluster': 3,
  'black-hole': 4,
  galaxy: 5,
  planet: 6,
  elliptical: 7,
  'supernova-remnant': 8,
  pulsar: 9,
  'planetary-nebula': 10,
} as const;

// what is drawn around a pulsar, passed to the shader as a number
export const PULSAR_SURROUNDINGS = { none: 0, 'wind-nebula': 1, planets: 2, 'magnetic-field': 3 } as const;

// Illustrative. The faster one of two turns faster here too, but all of them much slower than in reality.
export interface PulsarStyle {
  // between the axis it turns around and its beams
  readonly tiltDeg: number;
  readonly turnsPerSecond: number;
  // how much a beam widens on its way
  readonly beamWidth: number;
  readonly surroundings?: keyof typeof PULSAR_SURROUNDINGS;
}

export interface Landmark extends FocusTarget {
  readonly look: keyof typeof LANDMARK_LOOKS;
  // longitude and latitude in degrees, distance from the Sun in light-years
  readonly galactic: readonly [longitude: number, latitude: number, distance: number];
  // in light-years, for stars and black holes the size of their glow
  readonly radius: number;
  // for the look of the same name
  readonly pulsar?: PulsarStyle;
  // the distance as it is told, where it is not well known
  readonly distanceText?: string;
  readonly facts: readonly Fact[];
}

export const LANDMARKS: readonly Landmark[] = [
  {
    id: SUN_ID, name: 'Sonne', type: 'Stern', color: '#ffd27a', look: 'star', galactic: [0, 0, 0], radius: 0.3,
    description: 'Hier sind wir. Alle Sterne, die du nachts mit freiem Auge siehst, liegen in dieser kleinen Ecke.',
    facts: [
      { label: 'Umlauf ums Zentrum', value: 'rund 230 Mio. Jahre' },
      { label: 'Tempo', value: 'rund 850 000 km/h' },
      { label: 'Zu Hause im', value: 'Orionarm' },
    ],
  },
  {
    id: ALPHA_CENTAURI_ID, name: 'Alpha Centauri', type: 'Dreifachstern', color: '#ffe0a0', look: 'star', galactic: [315.74, -0.686, 4.365], radius: 0.05,
    description: 'Unsere Nachbarn: zwei sonnenähnliche Sterne und der Rote Zwerg Proxima, der nächste Stern nach der Sonne.',
    distanceText: '4,2 bis 4,4 Lichtjahre',
    facts: [
      { label: 'Sterne', value: '3' },
      { label: 'Voyager 1 bräuchte', value: 'rund 75 000 Jahre' },
    ],
  },
  {
    id: CENTER_ID, name: 'Sagittarius A*', type: 'Schwarzes Loch', color: '#ffab5e', look: 'black-hole', galactic: [0, 0, 26580], radius: 1,
    description: 'Das riesige Schwarze Loch in der Mitte der Milchstraße. Hier viel zu groß gezeichnet.',
    distanceText: 'rund 26 700 Lichtjahre',
    facts: [
      { label: 'Masse', value: '4,3 Mio. Sonnen' },
      { label: 'Erstes Bild', value: '2022' },
    ],
  },
  {
    id: 'M42', name: 'Orionnebel', type: 'Gasnebel', color: '#ff8fb0', look: 'nebula', galactic: [209, -19.4, 1340], radius: 12,
    description: 'Die nächste große Sternfabrik. Mit freiem Auge als Fleck unter dem Gürtel des Orion zu sehen.',
    facts: [
      { label: 'Durchmesser', value: 'rund 24 Lichtjahre' },
      { label: 'Junge Sterne', value: 'rund 2 000' },
    ],
  },
  {
    id: 'M8', name: 'Lagunennebel', type: 'Gasnebel', color: '#ff7f9c', look: 'nebula', galactic: [5.96, -1.17, 4100], radius: 50,
    description: 'Leuchtendes Gas im Schützen, von jungen heißen Sternen zum Strahlen gebracht.',
    facts: [{ label: 'Durchmesser', value: 'rund 100 Lichtjahre' }],
  },
  {
    id: 'M16', name: 'Adlernebel', type: 'Gasnebel', color: '#8fd8c0', look: 'nebula', galactic: [16.95, 0.79, 5700], radius: 35,
    description: 'Hier stehen die „Säulen der Schöpfung“, das berühmteste Bild des Hubble-Teleskops.',
    facts: [{ label: 'Durchmesser', value: 'rund 70 Lichtjahre' }],
  },
  {
    id: 'Rosette', name: 'Rosettennebel', type: 'Gasnebel', color: '#ff6f86', look: 'nebula', galactic: [206.3, -2.1, 5000], radius: 65,
    description: 'Ein Ring aus Gas. Die jungen Sterne in der Mitte haben das Loch hineingeblasen.',
    facts: [{ label: 'Durchmesser', value: 'rund 130 Lichtjahre' }],
  },
  {
    id: 'Carina', name: 'Carinanebel', type: 'Gasnebel', color: '#ff9a7a', look: 'nebula', galactic: [287.6, -0.6, 8500], radius: 150,
    description: 'Viermal so hell wie der Orionnebel. Darin steht Eta Carinae, ein Stern kurz vor der Explosion.',
    facts: [{ label: 'Durchmesser', value: 'rund 300 Lichtjahre' }],
  },
  {
    id: 'M1', name: 'Krebsnebel', type: 'Supernova-Rest', color: '#8fc6ff', look: 'nebula', galactic: [184.56, -5.78, 6500], radius: 5.5,
    description: 'Rest eines Sterns, dessen Explosion Menschen im Jahr 1054 sogar am Tag gesehen haben.',
    facts: [
      { label: 'Durchmesser', value: 'rund 11 Lichtjahre' },
      { label: 'Pulsar in der Mitte', value: '30 Drehungen pro s' },
    ],
  },
  {
    id: 'M45', name: 'Plejaden', type: 'Offener Sternhaufen', color: '#a8c8ff', look: 'open-cluster', galactic: [166.6, -23.5, 444], radius: 9,
    description: 'Das Siebengestirn, ein junger Sternhaufen. Als er entstand, lebten auf der Erde Dinosaurier.',
    facts: [
      { label: 'Alter', value: 'rund 100 Mio. Jahre' },
      { label: 'Sterne', value: 'über 1 000' },
    ],
  },
  {
    id: 'hChi', name: 'h und χ Persei', type: 'Offener Sternhaufen', color: '#b8d0ff', look: 'open-cluster', galactic: [134.9, -3.7, 7500], radius: 35,
    description: 'Zwei junge Sternhaufen nebeneinander im Perseus-Arm, im Fernglas ein Prachtstück.',
    facts: [{ label: 'Alter', value: 'rund 14 Mio. Jahre' }],
  },
  {
    id: 'M13', name: 'Herkuleshaufen', type: 'Kugelsternhaufen', color: '#ffd9a0', look: 'globular-cluster', galactic: [59, 40.9, 23000], radius: 72,
    description: 'Uralter Kugelsternhaufen. 1974 schickten Menschen eine Funkbotschaft dorthin.',
    facts: [
      { label: 'Sterne', value: 'mehrere 100 000' },
      { label: 'Alter', value: 'rund 12 Mrd. Jahre' },
      { label: 'Botschaft kommt an', value: 'in rund 23 000 Jahren' },
    ],
  },
  {
    id: 'OmegaCen', name: 'Omega Centauri', type: 'Kugelsternhaufen', color: '#ffcf8f', look: 'globular-cluster', galactic: [309.1, 14.97, 17000], radius: 75,
    description: 'Der größte Kugelsternhaufen der Milchstraße, vielleicht der Kern einer verschluckten Galaxie.',
    facts: [
      { label: 'Sterne', value: 'rund 10 Mio.' },
      { label: 'Alter', value: 'rund 12 Mrd. Jahre' },
    ],
  },
  {
    id: 'Tuc47', name: '47 Tucanae', type: 'Kugelsternhaufen', color: '#ffe0b0', look: 'globular-cluster', galactic: [305.9, -44.9, 14700], radius: 60,
    description: 'Zweithellster Kugelsternhaufen am Himmel, von der Südhalbkugel aus mit freiem Auge zu sehen.',
    facts: [{ label: 'Sterne', value: 'rund 1 Mio.' }],
  },
  {
    id: 'Sirius', name: 'Sirius', type: 'Doppelstern', color: '#cfe0ff', look: 'star', galactic: [227.2, -8.9, 8.6], radius: 0.1,
    description: 'Der hellste Stern am Nachthimmel.',
    distanceText: '8,6 Lichtjahre',
    facts: [{ label: 'Leuchtkraft', value: 'rund 25 Sonnen' }],
  },
  {
    id: 'Trappist', name: 'TRAPPIST-1', type: 'Stern (Roter Zwerg)', color: '#ff7a5c', look: 'star', galactic: [69.7, -56.6, 40.7], radius: 0.1,
    description: 'Winziger Stern mit sieben Planeten, die alle ungefähr so groß wie die Erde sind.',
    facts: [{ label: 'Planeten', value: '7' }],
  },
  {
    id: 'Polaris', name: 'Polarstern', type: 'Riesenstern', color: '#fff0cf', look: 'star', galactic: [123.3, 26.5, 433], radius: 2,
    description: 'Steht fast genau über dem Nordpol und zeigt deshalb immer nach Norden.',
    facts: [{ label: 'Leuchtkraft', value: 'über 1 000 Sonnen' }],
  },
  {
    // placed where the star catalogue has it
    id: 'Betelgeuse', name: 'Beteigeuze', type: 'Riesenstern', color: '#ff9058', look: 'star', galactic: [199.8, -9, 498], radius: 2,
    description: 'Roter Überriese im Orion. Er wird als Supernova enden, irgendwann in den nächsten 100 000 Jahren.',
    distanceText: 'rund 500 bis 700 Lichtjahre',
    facts: [{ label: 'Durchmesser', value: 'rund 700 Sonnen' }],
  },
  {
    id: 'CygX1', name: 'Cygnus X-1', type: 'Schwarzes Loch', color: '#9fb8ff', look: 'black-hole', galactic: [71.33, 3.07, 7200], radius: 0.5,
    description: 'Das erste Objekt, das als Schwarzes Loch anerkannt wurde. Es saugt Gas von einem blauen Riesen ab.',
    facts: [{ label: 'Masse', value: 'rund 21 Sonnen' }],
  },
  {
    id: 'LMC', name: 'Große Magellansche Wolke', type: 'Begleitgalaxie', color: '#b9c8ff', look: 'galaxy', galactic: [280.47, -32.89, 163000], radius: 7000,
    description: 'Kleine Nachbargalaxie, die um die Milchstraße kreist oder gerade an ihr vorbeizieht.',
    facts: [{ label: 'Sterne', value: 'rund 20 Mrd.' }],
  },
  {
    id: 'SMC', name: 'Kleine Magellansche Wolke', type: 'Begleitgalaxie', color: '#a9bcf5', look: 'galaxy', galactic: [302.8, -44.3, 200000], radius: 4500,
    description: 'Die kleinere Begleiterin der Großen Magellanschen Wolke.',
    facts: [{ label: 'Sterne', value: 'einige Mrd.' }],
  },
  // new entries go to the end, the place in the list also shapes the picture
  {
    id: 'CasA', name: 'Cassiopeia A', type: 'Supernova-Rest', color: '#ff9d7a', look: 'supernova-remnant', galactic: [111.74, -2.13, 11000], radius: 8,
    description: 'Trümmer eines Sterns, der um 1680 am Himmel explodierte. Damals fiel das kaum jemandem auf.',
    distanceText: 'rund 11 000 Lichtjahre',
    facts: [{ label: 'Durchmesser', value: 'rund 16 Lichtjahre' }],
  },
  {
    id: 'Tycho', name: 'Tychos Supernova', type: 'Supernova-Rest', color: '#ffb37a', look: 'supernova-remnant', galactic: [120.09, 1.42, 8900], radius: 10,
    description: '1572 leuchtete hier plötzlich ein „neuer Stern“ auf. Tycho Brahe zeigte, dass sich auch der Himmel verändert.',
    distanceText: 'rund 8 000 bis 10 000 Lichtjahre',
    facts: [
      { label: 'Durchmesser', value: 'rund 20 Lichtjahre' },
      { label: 'Explosion gesehen', value: '1572' },
    ],
  },
  {
    id: 'KeplerSN', name: 'Keplers Supernova', type: 'Supernova-Rest', color: '#ff8f8a', look: 'supernova-remnant', galactic: [4.53, 6.82, 17000], radius: 8.5,
    description: 'Die letzte Supernova der Milchstraße, die Menschen mit freiem Auge gesehen haben. Johannes Kepler beobachtete sie 1604.',
    distanceText: 'höchstens 20 000 Lichtjahre',
    facts: [
      { label: 'Durchmesser', value: 'rund 17 Lichtjahre' },
      { label: 'Explosion gesehen', value: '1604' },
    ],
  },
  {
    id: 'VelaSNR', name: 'Vela-Supernovarest', type: 'Supernova-Rest', color: '#8fc8ff', look: 'supernova-remnant', galactic: [263.9, -3.3, 936], radius: 65,
    description: 'Eine riesige, zerfaserte Gasblase ganz in unserer Nähe. Am Himmel ist sie 16-mal so breit wie der Vollmond.',
    distanceText: 'rund 900 Lichtjahre',
    facts: [
      { label: 'Durchmesser', value: 'rund 130 Lichtjahre' },
      { label: 'Alter', value: 'rund 11 000 Jahre' },
    ],
  },
  {
    id: 'CygnusLoop', name: 'Cygnusbogen', type: 'Supernova-Rest', color: '#7fd6d0', look: 'supernova-remnant', galactic: [73.98, -8.56, 2400], radius: 60,
    description: 'Zarte Gasfäden im Schwan, auch als Schleiernebel bekannt. Die Druckwelle der Explosion läuft bis heute weiter.',
    distanceText: 'rund 2 400 Lichtjahre',
    facts: [
      { label: 'Durchmesser', value: 'rund 120 Lichtjahre' },
      { label: 'Alter', value: 'rund 20 000 Jahre' },
    ],
  },
  {
    id: 'SN1987A', name: 'SN 1987A', type: 'Supernova-Rest', color: '#ffa0b8', look: 'supernova-remnant', galactic: [279.7, -31.94, 168000], radius: 0.7,
    description: 'Die nächste Supernova seit Keplers Zeiten, in der Großen Magellanschen Wolke. Ein Ring aus Gas leuchtet um die Trümmer.',
    distanceText: 'rund 168 000 Lichtjahre',
    facts: [
      { label: 'Explosion gesehen', value: '1987' },
      { label: 'Durchmesser des Rings', value: 'rund 1,3 Lichtjahre' },
    ],
  },
  {
    id: 'VelaPulsar', name: 'Vela-Pulsar', type: 'Pulsar', color: '#a9d4ff', look: 'pulsar', galactic: [263.55, -2.79, 936], radius: 0.5,
    pulsar: { tiltDeg: 65, turnsPerSecond: 0.2, beamWidth: 0.1, surroundings: 'wind-nebula' },
    description: 'Der Kern des Sterns, dessen Explosion den Vela-Supernovarest hinterließ. Hier dreht er sich zum Zuschauen viel langsamer.',
    distanceText: 'rund 900 Lichtjahre',
    facts: [
      { label: 'Art', value: 'Pulsar' },
      { label: 'Drehungen pro s', value: '11' },
    ],
  },
  {
    id: 'Geminga', name: 'Geminga', type: 'Pulsar', color: '#b8c4ff', look: 'pulsar', galactic: [195.13, 4.27, 815], radius: 0.5,
    pulsar: { tiltDeg: 40, turnsPerSecond: 0.15, beamWidth: 0.2 },
    description: 'Einer der nächsten Pulsare. Lange war rätselhaft, was hier so stark im Gammalicht strahlt.',
    distanceText: 'rund 800 Lichtjahre',
    facts: [
      { label: 'Art', value: 'Pulsar' },
      { label: 'Drehungen pro s', value: '4' },
      { label: 'Alter', value: 'rund 340 000 Jahre' },
    ],
  },
  {
    id: 'B1919', name: 'Erster Pulsar', type: 'Pulsar', color: '#9fe0ff', look: 'pulsar', galactic: [55.78, 3.5, 1000], radius: 0.5,
    pulsar: { tiltDeg: 50, turnsPerSecond: 0.09, beamWidth: 0.05 },
    description:
      'PSR B1919+21, 1967 von Jocelyn Bell entdeckt. Sein Signal kam so regelmäßig, dass es im Scherz „kleine grüne Männchen“ hieß.',
    distanceText: 'grob 1 000 Lichtjahre',
    facts: [
      { label: 'Art', value: 'Pulsar' },
      { label: 'Eine Drehung', value: '1,34 s' },
    ],
  },
  {
    id: 'Ter5ad', name: 'Schnellster Pulsar', type: 'Pulsar', color: '#c4e4ff', look: 'pulsar', galactic: [3.85, 1.69, 18000], radius: 0.5,
    pulsar: { tiltDeg: 80, turnsPerSecond: 0.45, beamWidth: 0.16 },
    description: 'PSR J1748−2446ad im Sternhaufen Terzan 5. Kein anderer bekannter Pulsar dreht sich so schnell.',
    distanceText: 'rund 18 000 Lichtjahre',
    facts: [
      { label: 'Art', value: 'Pulsar' },
      { label: 'Drehungen pro s', value: '716' },
      { label: 'Durchmesser', value: 'höchstens 32 km' },
    ],
  },
  {
    id: 'B1257', name: 'Pulsar mit Planeten', type: 'Pulsar', color: '#a4b8ff', look: 'pulsar', galactic: [311.3, 75.41, 2300], radius: 0.5,
    pulsar: { tiltDeg: 60, turnsPerSecond: 0.32, beamWidth: 0.09, surroundings: 'planets' },
    description: 'Bei PSR B1257+12 wurden 1992 die ersten Planeten außerhalb des Sonnensystems bestätigt.',
    distanceText: 'rund 2 300 Lichtjahre',
    facts: [
      { label: 'Art', value: 'Pulsar' },
      { label: 'Drehungen pro s', value: '161' },
      { label: 'Planeten', value: '3' },
    ],
  },
  {
    id: 'SGR1806', name: 'SGR 1806−20', type: 'Pulsar (Magnetar)', color: '#d0a0ff', look: 'pulsar', galactic: [10, -0.24, 28000], radius: 0.5,
    pulsar: { tiltDeg: 25, turnsPerSecond: 0.06, beamWidth: 0.28, surroundings: 'magnetic-field' },
    description:
      'Ein Magnetar, ein Neutronenstern mit extrem starkem Magnetfeld. Sein Ausbruch 2004 war sogar in der Lufthülle der Erde messbar.',
    distanceText: 'geschätzt 28 000 bis 42 000 Lichtjahre',
    facts: [
      { label: 'Art', value: 'Magnetar' },
      { label: 'Eine Drehung', value: '7,6 s' },
    ],
  },
  {
    id: 'M57', name: 'Ringnebel', type: 'Planetarischer Nebel', color: '#6fd8c8', look: 'planetary-nebula', galactic: [63.17, 13.98, 2570], radius: 0.5,
    description: 'Ein sterbender Stern hat seine Hülle abgestoßen. So ähnlich wird in Milliarden Jahren auch die Sonne enden.',
    distanceText: 'rund 2 600 Lichtjahre',
    facts: [
      { label: 'Durchmesser', value: 'rund 1 Lichtjahr' },
      { label: 'Übrig bleibt', value: 'ein Weißer Zwerg' },
    ],
  },
  {
    id: 'Helix', name: 'Helixnebel', type: 'Planetarischer Nebel', color: '#66c4e8', look: 'planetary-nebula', galactic: [36.16, -57.12, 650], radius: 1.4,
    description: 'Einer der nächsten Nebel dieser Art. Wegen seiner Form heißt er auch „Auge Gottes“.',
    distanceText: 'rund 650 Lichtjahre',
    facts: [
      { label: 'Durchmesser', value: 'rund 3 Lichtjahre' },
      { label: 'Alter', value: 'rund 10 000 Jahre' },
    ],
  },
  {
    id: 'M27', name: 'Hantelnebel', type: 'Planetarischer Nebel', color: '#8fe0a8', look: 'planetary-nebula', galactic: [60.84, -3.7, 1270], radius: 1.44,
    description: 'Der erste Nebel dieser Art, der entdeckt wurde: 1764 von Charles Messier. Schon im Fernglas zu sehen.',
    distanceText: 'rund 1 300 Lichtjahre',
    facts: [{ label: 'Durchmesser', value: 'rund 3 Lichtjahre' }],
  },
  {
    // placed in the middle of the Carina Nebula, which it belongs to
    id: 'EtaCarinae', name: 'Eta Carinae', type: 'Riesenstern', color: '#ffb890', look: 'star', galactic: [287.6, -0.63, 8500], radius: 2,
    description: 'Mindestens zwei Riesensterne im Carinanebel. Um 1843 war Eta Carinae für kurze Zeit der zweithellste Stern am Himmel.',
    distanceText: 'rund 7 500 Lichtjahre',
    facts: [{ label: 'Leuchtkraft', value: 'rund 5 Mio. Sonnen' }],
  },
  {
    id: 'Vega', name: 'Wega', type: 'Stern', color: '#cfdcff', look: 'star', galactic: [67.45, 19.24, 25], radius: 0.1,
    description: 'Hellster Stern der Leier. In rund 12 000 Jahren zeigt die Erdachse in ihre Nähe, dann ist sie der neue Polarstern.',
    facts: [{ label: 'Leuchtkraft', value: 'rund 47 Sonnen' }],
  },
  {
    id: 'Barnard', name: 'Barnards Stern', type: 'Stern (Roter Zwerg)', color: '#ff8a5c', look: 'star', galactic: [31.01, 14.06, 5.96], radius: 0.05,
    description: 'Nach den drei Sternen von Alpha Centauri der nächste. Kein anderer Stern wandert so schnell über unseren Himmel.',
    distanceText: '6 Lichtjahre',
    facts: [
      { label: 'Art', value: 'Roter Zwerg' },
      { label: 'Masse', value: '0,16 Sonnen' },
    ],
  },
  {
    id: 'GaiaBH1', name: 'Gaia BH1', type: 'Schwarzes Loch', color: '#ffd08a', look: 'black-hole', galactic: [22.63, 18.05, 1560], radius: 0.5,
    description: 'Das nächste bekannte Schwarze Loch. Ein Stern wie die Sonne kreist darum, nur dadurch verriet es sich.',
    distanceText: 'rund 1 600 Lichtjahre',
    facts: [{ label: 'Masse', value: 'rund 9 Sonnen' }],
  },
];
