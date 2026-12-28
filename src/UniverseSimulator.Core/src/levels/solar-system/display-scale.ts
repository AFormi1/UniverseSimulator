import { MathUtils, type Vector3 } from 'three';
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

type SizedBody = Pick<CelestialBody, 'radiusKm' | 'overviewSize'>;

const trueRadiusLog = ({ radiusKm }: SizedBody): number => Math.log(radiusKm / AU_KM);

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

  // a share of 0 gives the true size, whatever the scale is
  bodyRadius(body: SizedBody, enlargementShare = 1): number {
    return Math.exp(mix(trueRadiusLog(body), this.enlargedRadiusLog(body), this.enlargement * enlargementShare));
  }

  // the share at which an enlarged body is no larger than the given radius, if it is not larger in reality
  enlargementShareWithin(body: SizedBody, maxRadius: number): number {
    const trueRadius = trueRadiusLog(body);
    return MathUtils.clamp((Math.log(maxRadius) - trueRadius) / (this.enlargedRadiusLog(body) - trueRadius), 0, 1);
  }

  private enlargedRadiusLog({ overviewSize }: SizedBody): number {
    return mix(Math.log(overviewSize * 0.06), Math.log(overviewSize), this.logAmount);
  }
}
