import type { PerspectiveCamera, Vector3 } from 'three';

// The usual flat projection stretches spheres near the edges of the screen into ellipses.
// This stereographic one keeps them round and is the same in the middle of the screen.

// Directions this close to straight behind the camera have no place on the screen.
// The value is the projected depth as a share of the distance, here 150 degrees from the view direction.
const MIN_DEPTH_SHARE = 0.067;

// has to do the same as projectToClip
export const PROJECTION_GLSL = `
vec4 project(vec4 viewPosition) {
  float distance = length(viewPosition.xyz);
  // rounded to 0 straight behind the camera, a triangle there would cover the whole screen
  float depth = max((distance - viewPosition.z) * .5, .001 * distance);
  vec4 clip = projectionMatrix * vec4(viewPosition.xy, -depth, 1.);
  // beyond the far plane
  if (depth < ${MIN_DEPTH_SHARE} * distance) clip.z = 2. * clip.w;
  return clip;
}
`;

// turns a scene position into normalized screen coordinates and returns its projected depth, null when out of view
export function projectToClip(position: Vector3, camera: PerspectiveCamera): number | null {
  position.applyMatrix4(camera.matrixWorldInverse);
  const distance = position.length();
  const depth = (distance - position.z) / 2;
  if (depth <= MIN_DEPTH_SHARE * distance) return null;
  position.z = -depth;
  position.applyMatrix4(camera.projectionMatrix);
  return position.z < 1 ? depth : null;
}
