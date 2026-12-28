import type { Quaternion, Vector3 } from 'three';
import type { LevelLabel } from '../../../engine/level';

// something small that stays with a body: a satellite around it or a landing site on it
export interface Companion {
  readonly parentId: string;
  readonly label: LevelLabel;
  readonly position: Vector3;
  // the view turns with it: y points away from the body
  readonly rotation: Quaternion;
  // where it is looked at from, relative to that rotation, the distance is in its radii
  readonly pose: { readonly radii: number; readonly polarAngle: number; readonly azimuth: number };
  radius(): number;
}
