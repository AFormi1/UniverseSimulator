import type { Vector3 } from 'three';
import { mix } from '../../engine/math';
import type { CelestialBody } from './data/bodies';
import { AU_KM } from './ephemeris';

// Distances are mapped in JavaScript and in the shaders: change both together.
export const SCALE_GLSL = `
uniform float K, F;
uniform vec3 org;

vec3 pl(vec3 v) {
  float r = length(v);
  v *= r > 0. ? mix(r, 12. * log(1. + r * 10.) / 2.302585, K) / r : 0.;
  v.y *= 1. - F;
  return v - org;
}
`;

export class DisplayScale {
  // the property names of the uniforms are their names in SCALE_GLSL
  readonly uniforms = { K: { value: 1 }, F: { value: 0 } };
  // 1 = bodies enlarged, 0 = real size
  enlargement = 1;

  // 1 = logarithmic distances, 0 = linear
  get logAmount(): number {
    return this.uniforms.K.value;
  }

  set logAmount(value: number) {
    this.uniforms.K.value = value;
  }

  // 1 = flat for the 2D view
  get flatness(): number {
    return this.uniforms.F.value;
  }

  set flatness(value: number) {
    this.uniforms.F.value = value;
  }

  distance(radiusAu: number): number {
    return mix(radiusAu, 12 * Math.log10(1 + radiusAu / 0.1), this.logAmount);
  }

  // the inverse of distance() at the logarithmic scale
  static radiusAuAt(logDistance: number): number {
    return 0.1 * (10 ** (logDistance / 12) - 1);
  }

  // position in AU to position in the scene
  place(positionAu: Vector3): Vector3 {
    const radius = positionAu.length();
    const placed = positionAu.clone().multiplyScalar(radius ? this.distance(radius) / radius : 0);
    placed.y *= 1 - this.flatness;
    return placed;
  }

  bodyRadius(body: CelestialBody): number {
    const log = Math.log;
    const enlarged = mix(log(body.overviewSize * 0.06), log(body.overviewSize), this.logAmount);
    return Math.exp(mix(log(body.radiusKm / AU_KM), enlarged, this.enlargement));
  }
}
