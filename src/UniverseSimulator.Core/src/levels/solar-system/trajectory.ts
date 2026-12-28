import { Vector3 } from 'three';
import { DAY_MS } from '../../engine/math';

// seconds since 1970, position in AU, velocity in AU per day, written by scripts/prepare-probes.mjs
export type TrajectoryPoint = readonly [number, number, number, number, number, number, number];

// Position in AU relative to the Sun, before and after the path its first and last point.
// The script checks the same curve against the original data, change both together.
export function positionAt(path: readonly TrajectoryPoint[], timeMs: number): Vector3 {
  const seconds = Math.min(path[path.length - 1][0], Math.max(path[0][0], timeMs / 1e3));
  let first = 0;
  let last = path.length - 1;
  while (last - first > 1) {
    const middle = (first + last) >> 1;
    if (path[middle][0] <= seconds) first = middle;
    else last = middle;
  }
  const from = path[first];
  const to = path[last];
  const days = ((to[0] - from[0]) * 1e3) / DAY_MS;
  const u = (seconds - from[0]) / (to[0] - from[0]);
  const v = 1 - u;
  return new Vector3()
    .addScaledVector(new Vector3(from[1], from[2], from[3]), (1 + 2 * u) * v * v)
    .addScaledVector(new Vector3(from[4], from[5], from[6]), u * v * v * days)
    .addScaledVector(new Vector3(to[1], to[2], to[3]), u * u * (3 - 2 * u))
    .addScaledVector(new Vector3(to[4], to[5], to[6]), -u * u * v * days);
}
