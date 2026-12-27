import { MakeTime, Observer, RotateVector, Rotation_HOR_EQJ, Vector as SkyVector } from 'astronomy-engine';
import { Matrix4, Quaternion, type Vector3 } from 'three';
import type { Place } from '../../engine/place';
import { toEcliptic } from './ephemeris';

// turns directions at a place on Earth, with x to the east, y up and z to the south, into directions in the scene
export function horizonFrame({ latitudeDeg, longitudeDeg }: Place, timeMs: number): Quaternion {
  const time = MakeTime(new Date(timeMs));
  const rotation = Rotation_HOR_EQJ(time, new Observer(latitudeDeg, longitudeDeg, 0));
  // the library uses x to the north, y to the west and z up
  const toScene = (north: number, west: number, up: number): Vector3 =>
    toEcliptic(RotateVector(rotation, new SkyVector(north, west, up, time)));
  return new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(toScene(0, -1, 0), toScene(0, 0, 1), toScene(-1, 0, 0)),
  );
}
