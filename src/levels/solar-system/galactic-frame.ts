import { Matrix4, Quaternion, Vector3 } from 'three';

// galactic axes in the scene: to the north pole of the galaxy, in the direction of its rotation, to its center
const POLE = new Vector3(-0.86767, 0.49715, 0.00035).normalize();
const ROTATION = POLE.clone().cross(new Vector3(-0.05488, -0.09648, 0.99382)).normalize();
const CENTER = ROTATION.clone().cross(POLE);

// turns galactic directions into directions in the scene, see Level.galacticFrame
export const GALACTIC_FRAME = new Quaternion().setFromRotationMatrix(
  new Matrix4().makeBasis(CENTER, POLE, ROTATION.clone().negate()),
);
