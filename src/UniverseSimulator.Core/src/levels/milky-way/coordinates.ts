import { Vector3 } from 'three';
import { DEG_TO_RAD } from '../../engine/math';

// Scene: 1 unit is 1000 light-years, the galactic centre is the origin, y points to the galactic north pole.
// The Sun sits on the negative x axis. The galaxy turns clockwise when seen from the north.

export const UNITS_PER_KILOPARSEC = 3.26156;
const LIGHT_YEARS_PER_UNIT = 1000;

// Reid et al. 2019
export const SUN_POSITION = new Vector3(-8.15 * UNITS_PER_KILOPARSEC, 0, 0);

export const lightYears = (value: number): number => value / LIGHT_YEARS_PER_UNIT;
export const toLightYears = (units: number): number => units * LIGHT_YEARS_PER_UNIT;

// [to the centre, in the direction of rotation, to the north] in light-years, as in the catalogue files
export type CatalogPosition = readonly [toCenter: number, withRotation: number, north: number];

// relative to the Sun
export const fromCatalog = ([toCenter, withRotation, north]: readonly [...CatalogPosition, ...number[]]): Vector3 =>
  new Vector3(lightYears(toCenter), lightYears(north), -lightYears(withRotation));

// relative to the Sun
export function fromGalactic(longitudeDeg: number, latitudeDeg: number, distanceLy: number): Vector3 {
  const longitude = longitudeDeg * DEG_TO_RAD;
  const latitude = latitudeDeg * DEG_TO_RAD;
  const planeDistance = distanceLy * Math.cos(latitude);
  return fromCatalog([
    planeDistance * Math.cos(longitude),
    planeDistance * Math.sin(longitude),
    distanceLy * Math.sin(latitude),
  ]);
}

// The azimuth is 0 at the Sun and grows in the direction of rotation.
export const fromAzimuth = (azimuth: number, radius: number): Vector3 =>
  new Vector3(-Math.cos(azimuth) * radius, 0, -Math.sin(azimuth) * radius);

export const azimuthOf = (x: number, z: number): number => Math.atan2(-z, -x);
