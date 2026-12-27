// Reid et al. 2019 (ApJ 885, 131), table 2: logarithmic spirals fitted to measured star-forming regions.
// Azimuths and pitch angles in degrees, radii in kiloparsecs. An arm winds inwards as the azimuth grows.
export interface SpiralArm {
  readonly name?: string;
  readonly labelAzimuth?: number;
  // where the arm has been measured
  readonly measured: readonly [from: number, to: number];
  // how far it is continued, beyond the measured part this is a guess
  readonly drawn: readonly [from: number, to: number];
  readonly kinkAzimuth: number;
  readonly kinkRadius: number;
  // before and after the kink
  readonly pitches: readonly [number, number];
  readonly strength: number;
}

export const SPIRAL_ARMS: readonly SpiralArm[] = [
  {
    measured: [5, 54], drawn: [-10, 70], kinkAzimuth: 18, kinkRadius: 4.46, pitches: [-1, 19.5], strength: 0.5,
  },
  {
    name: 'Scutum-Centaurus-Arm', labelAzimuth: -75,
    measured: [0, 104], drawn: [-300, 135], kinkAzimuth: 23, kinkRadius: 4.91, pitches: [14.1, 12.1], strength: 1,
  },
  {
    name: 'Sagittarius-Arm', labelAzimuth: 72,
    measured: [2, 97], drawn: [-200, 265], kinkAzimuth: 24, kinkRadius: 6.04, pitches: [17.1, 1], strength: 0.75,
  },
  {
    name: 'Orionarm (unserer)', labelAzimuth: 27,
    measured: [-8, 34], drawn: [-35, 60], kinkAzimuth: 9, kinkRadius: 8.26, pitches: [11.4, 11.4], strength: 0.6,
  },
  {
    name: 'Perseus-Arm', labelAzimuth: -45,
    measured: [-23, 115], drawn: [-130, 360], kinkAzimuth: 40, kinkRadius: 8.87, pitches: [10.3, 8.7], strength: 1,
  },
  {
    // continues as the Norma arm on the other side of the centre
    name: 'Äußerer Arm', labelAzimuth: 40,
    measured: [-16, 71], drawn: [-80, 365], kinkAzimuth: 18, kinkRadius: 12.24, pitches: [3, 9.4], strength: 0.7,
  },
];
