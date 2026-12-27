import { Body, GeoMoon, HelioVector, JupiterMoons, RotationAxis } from 'astronomy-engine';
import { Matrix4, Quaternion, Vector3 } from 'three';
import { DAY_MS, DEG_TO_RAD } from '../../engine/math';
import type { CelestialBody, JupiterMoonName, KeplerElements, Spin } from './data/bodies';

export const AU_KM = 149597870.7;
export const LIGHT_SECONDS_PER_AU = 499.0048;
// orbits above this eccentricity need special care around perihelion
export const HIGH_ECCENTRICITY = 0.8;

const J2000_MS = Date.UTC(2000, 0, 1, 12);

// obliquity of the ecliptic in radians
const OBLIQUITY = 0.4090928;
const COS_OBLIQUITY = Math.cos(OBLIQUITY);
const SIN_OBLIQUITY = Math.sin(OBLIQUITY);

// equatorial to ecliptic coordinates, with y pointing up
export const toEcliptic = (v: { x: number; y: number; z: number }): Vector3 =>
  new Vector3(v.x, -v.y * SIN_OBLIQUITY + v.z * COS_OBLIQUITY, -(v.y * COS_OBLIQUITY + v.z * SIN_OBLIQUITY));

function keplerPosition(elements: KeplerElements, periodDays: number, timeMs: number): Vector3 {
  const { semiMajorAxisAu: a, eccentricity: e } = elements;
  const orbits = (timeMs - Date.parse(elements.perihelionDate)) / DAY_MS / periodDays;
  const meanAnomaly = 2 * Math.PI * (orbits % 1);
  let eccentricAnomaly = e > HIGH_ECCENTRICITY ? Math.PI * Math.sign(meanAnomaly || 1) : meanAnomaly;
  for (let step = 0; step < 30; step++) {
    eccentricAnomaly -=
      (eccentricAnomaly - e * Math.sin(eccentricAnomaly) - meanAnomaly) / (1 - e * Math.cos(eccentricAnomaly));
  }
  const planeX = a * (Math.cos(eccentricAnomaly) - e);
  const planeY = a * Math.sqrt(1 - e * e) * Math.sin(eccentricAnomaly);
  const argument = elements.perihelionArgumentDeg * DEG_TO_RAD;
  const node = elements.ascendingNodeDeg * DEG_TO_RAD;
  const inclination = elements.inclinationDeg * DEG_TO_RAD;
  const x = planeX * Math.cos(argument) - planeY * Math.sin(argument);
  const y = planeX * Math.sin(argument) + planeY * Math.cos(argument);
  return new Vector3(
    x * Math.cos(node) - y * Math.cos(inclination) * Math.sin(node),
    y * Math.sin(inclination),
    -(x * Math.sin(node) + y * Math.cos(inclination) * Math.cos(node)),
  );
}

// position in AU relative to the Sun, for bodies that do not orbit a planet
export function heliocentricPosition(body: CelestialBody, timeMs: number): Vector3 {
  switch (body.orbit.source) {
    case 'fixed':
      return new Vector3();
    case 'kepler':
      return keplerPosition(body.orbit.elements, body.periodDays!, timeMs);
    case 'planet':
      return toEcliptic(HelioVector(body.id as Body, new Date(timeMs)));
    default:
      throw new Error(`${body.id} has no heliocentric position`);
  }
}

// positions in AU relative to the parent planet at one point in time
export function createMoonEphemeris(timeMs: number): (body: CelestialBody) => Vector3 {
  const date = new Date(timeMs);
  let jupiterMoons: ReturnType<typeof JupiterMoons> | undefined;
  const jupiterMoon = (name: JupiterMoonName) => (jupiterMoons ??= JupiterMoons(date))[name];
  return (body) => {
    switch (body.orbit.source) {
      case 'earth-moon':
        return toEcliptic(GeoMoon(date));
      case 'jupiter-moon':
        return toEcliptic(jupiterMoon(body.orbit.moon));
      default:
        throw new Error(`${body.id} is not a moon`);
    }
  };
}

// turns the x axis of a body to its prime meridian and the y axis to its north pole
export function basisRotation(meridian: Vector3, pole: Vector3): Quaternion {
  const side = new Vector3().crossVectors(meridian, pole).normalize();
  const alignedMeridian = new Vector3().crossVectors(pole, side);
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(alignedMeridian, pole, side));
}

function axisAt(bodyId: string, spin: Spin, timeMs: number): { north: Vector3; spinDeg: number } {
  if (spin.source === 'engine') {
    const axis = RotationAxis(bodyId as Body, new Date(timeMs));
    return { north: new Vector3(axis.north.x, axis.north.y, axis.north.z), spinDeg: axis.spin };
  }
  const rightAscension = spin.poleRightAscensionDeg * DEG_TO_RAD;
  const declination = spin.poleDeclinationDeg * DEG_TO_RAD;
  return {
    north: new Vector3(
      Math.cos(declination) * Math.cos(rightAscension),
      Math.cos(declination) * Math.sin(rightAscension),
      Math.sin(declination),
    ),
    spinDeg: spin.meridianDeg + (((timeMs - J2000_MS) / DAY_MS / spin.periodDays) % 1) * 360,
  };
}

export function rotationAt(bodyId: string, spin: Spin, timeMs: number): Quaternion {
  const { north, spinDeg } = axisAt(bodyId, spin, timeMs);
  const pole = toEcliptic(north).normalize();
  const node = toEcliptic({ x: -north.y, y: north.x, z: 0 }).normalize();
  const spinAngle = spinDeg * DEG_TO_RAD;
  const meridian = node
    .clone()
    .multiplyScalar(Math.cos(spinAngle))
    .addScaledVector(new Vector3().crossVectors(pole, node), Math.sin(spinAngle));
  return basisRotation(meridian, pole);
}
