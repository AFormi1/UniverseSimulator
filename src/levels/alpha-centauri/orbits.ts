import { Vector3 } from 'three';
import { YEAR_SECONDS } from '../../engine/clock';
import { DAY_MS, DEG_TO_RAD } from '../../engine/math';
import { orbitPlanePosition } from '../shared/kepler';

// B around A, Akeson et al. 2021. Checked against the positions measured from 2010 to 2019.
export const PAIR_PERIOD_MS = 79.762 * YEAR_SECONDS * 1e3;
export const PAIR_CLOSEST_MS = Date.UTC(1955, 0, 1) + 0.564 * YEAR_SECONDS * 1e3;
const PAIR_ECCENTRICITY = 0.51947;
const PAIR_SEMI_MAJOR_AXIS_AU = 23.299;
const PAIR_INCLINATION = 79.243 * DEG_TO_RAD;
const PAIR_PERIAPSIS_ARGUMENT = 231.519 * DEG_TO_RAD;
const PAIR_NODE = 205.073 * DEG_TO_RAD;
const MASS_A = 1.0788;
const MASS_B = 0.9092;
// how far each star is from the common centre of mass, as a share of their distance
export const SHARE_A = -MASS_B / (MASS_A + MASS_B);
export const SHARE_B = MASS_A / (MASS_A + MASS_B);

// centre of A and B in the sky, Kervella et al. 2017
const RIGHT_ASCENSION = 219.91753 * DEG_TO_RAD;
const DECLINATION = -60.83713 * DEG_TO_RAD;

export const PLANET_PERIOD_MS = 11.18465 * DAY_MS;
export const PLANET_ORBIT_AU = 0.04848;

const { cos, sin } = Math;

// equatorial J2000 to the axes of the galaxy scene: to the galactic centre, to the north, against the rotation
const toGalaxyScene = ({ x, y, z }: Vector3): Vector3 =>
  new Vector3(
    -0.0548755604 * x - 0.8734370902 * y - 0.4838350155 * z,
    -0.867666149 * x - 0.1980763734 * y + 0.4559837762 * z,
    -(0.4941094279 * x - 0.44482963 * y + 0.7469822445 * z),
  );

// as seen from Earth
const NORTH = toGalaxyScene(
  new Vector3(-sin(DECLINATION) * cos(RIGHT_ASCENSION), -sin(DECLINATION) * sin(RIGHT_ASCENSION), cos(DECLINATION)),
);
const EAST = toGalaxyScene(new Vector3(-sin(RIGHT_ASCENSION), cos(RIGHT_ASCENSION), 0));
const AWAY = toGalaxyScene(
  new Vector3(cos(DECLINATION) * cos(RIGHT_ASCENSION), cos(DECLINATION) * sin(RIGHT_ASCENSION), sin(DECLINATION)),
);

function pairDirection(angleFromNode: number): Vector3 {
  const alongNode = cos(angleFromNode);
  const acrossNode = sin(angleFromNode) * cos(PAIR_INCLINATION);
  return new Vector3()
    .addScaledVector(NORTH, cos(PAIR_NODE) * alongNode - sin(PAIR_NODE) * acrossNode)
    .addScaledVector(EAST, sin(PAIR_NODE) * alongNode + cos(PAIR_NODE) * acrossNode)
    .addScaledVector(AWAY, sin(angleFromNode) * sin(PAIR_INCLINATION));
}

const PERIAPSIS_DIRECTION = pairDirection(PAIR_PERIAPSIS_ARGUMENT);
const QUARTER_DIRECTION = pairDirection(PAIR_PERIAPSIS_ARGUMENT + Math.PI / 2);

// from A to B in AU
export function pairOffsetAu(timeMs: number): Vector3 {
  const meanAnomaly = ((timeMs - PAIR_CLOSEST_MS) / PAIR_PERIOD_MS) * 2 * Math.PI;
  const { x, y } = orbitPlanePosition(PAIR_ECCENTRICITY, meanAnomaly);
  return new Vector3()
    .addScaledVector(PERIAPSIS_DIRECTION, x * PAIR_SEMI_MAJOR_AXIS_AU)
    .addScaledVector(QUARTER_DIRECTION, y * PAIR_SEMI_MAJOR_AXIS_AU);
}

// from Proxima to its planet in AU, only distance and period are known
export function planetOffsetAu(timeMs: number): Vector3 {
  const angle = (timeMs / PLANET_PERIOD_MS) * 2 * Math.PI;
  return new Vector3(cos(angle), 0, -sin(angle)).multiplyScalar(PLANET_ORBIT_AU);
}
