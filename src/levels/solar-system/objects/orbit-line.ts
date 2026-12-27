import {
  Color,
  Line,
  LinearSRGBColorSpace,
  type Scene,
  type IUniform,
} from 'three';
import { DAY_MS } from '../../../engine/math';
import { addObject, createGeometry, createMaterial, GLOW_OPTIONS } from '../../../engine/materials';
import type { CelestialBody } from '../data/bodies';
import { SCALE_GLSL, type DisplayScale } from '../display-scale';
import { HIGH_ECCENTRICITY } from '../../shared/kepler';
import { heliocentricPosition } from '../ephemeris';
import fragmentShader from '../shaders/orbit.frag.glsl?raw';
import vertexShader from '../shaders/orbit.vert.glsl?raw';

const SEGMENTS = 360;

export interface OrbitLine {
  update(timeMs: number, opacity: number): void;
}

export function createOrbitLine(
  scene: Scene,
  scaleUniforms: DisplayScale['uniforms'],
  body: CelestialBody,
  periodDays: number,
): OrbitLine {
  const { orbit } = body;
  const periodMs = periodDays * DAY_MS;
  const isEccentric = orbit.source === 'kepler' && orbit.elements.eccentricity > HIGH_ECCENTRICITY;
  const startMs = isEccentric ? Date.parse(orbit.elements.perihelionDate) - periodMs / 2 : Date.UTC(2000, 0, 1);

  const positions: number[] = [];
  const phases: number[] = [];
  for (let i = 0; i <= SEGMENTS; i++) {
    // an elongated orbit needs its points packed around perihelion
    const phase = isEccentric
      ? 0.5 + 0.5 * Math.sign(i - SEGMENTS / 2) * Math.pow(Math.abs((i * 2) / SEGMENTS - 1), 2.4)
      : i / SEGMENTS;
    const position = heliocentricPosition(body, startMs + phase * periodMs);
    positions.push(position.x, position.y, position.z);
    phases.push(phase);
  }

  const uniforms: Record<'ph' | 'al' | 'col', IUniform> = {
    ph: { value: 0 },
    al: { value: 1 },
    col: { value: new Color().setStyle(body.color, LinearSRGBColorSpace) },
  };
  const geometry = createGeometry({ position: [positions, 3], f: [phases, 1] });
  const material = createMaterial(
    SCALE_GLSL + vertexShader,
    fragmentShader,
    { ...scaleUniforms, ...uniforms },
    GLOW_OPTIONS,
  );
  const line = addObject(scene, new Line(geometry, material));

  return {
    // the glowing trail follows the body along the line
    update(timeMs, opacity) {
      uniforms.ph.value = ((((timeMs - startMs) / periodMs) % 1) + 1) % 1;
      uniforms.al.value = opacity;
      line.visible = opacity > 0.005;
    },
  };
}
