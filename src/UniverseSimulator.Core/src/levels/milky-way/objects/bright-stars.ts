import { MathUtils, Points, type Object3D } from 'three';
import { createGeometry, createMaterial, GLOW_OPTIONS } from '../../../engine/materials';
import type { CatalogStar } from '../catalogs';
import { fromCatalog } from '../coordinates';
import fragmentShader from '../shaders/round-point.frag.glsl?raw';
import vertexShader from '../shaders/bright-stars.vert.glsl?raw';

// blue at -0.3, white around 0.3 and orange at 1.6
function colorOf(colorIndex: number): [red: number, green: number, blue: number] {
  const warmth = MathUtils.clamp((colorIndex + 0.3) / 1.9, 0, 1);
  return [MathUtils.lerp(0.62, 1, Math.min(1, warmth * 2.2)), 0.92 - 0.3 * warmth * warmth, 1 - 0.62 * warmth];
}

// The real stars that are visible to the naked eye from the Sun, as bright as they look from the camera.
// The parent has its origin at the Sun.
export function createBrightStars(parent: Object3D, stars: readonly CatalogStar[]): void {
  const positions: number[] = [];
  const colors: number[] = [];
  const magnitudes: number[] = [];
  for (const star of stars) {
    const position = fromCatalog(star);
    const [, , , magnitude, colorIndex] = star;
    positions.push(...position);
    colors.push(...colorOf(colorIndex));
    magnitudes.push(magnitude - 5 * Math.log10(position.length()));
  }
  const geometry = createGeometry({ position: [positions, 3], c: [colors, 3], m: [magnitudes, 1] });
  const points = new Points(geometry, createMaterial(vertexShader, fragmentShader, {}, GLOW_OPTIONS));
  points.frustumCulled = false;
  parent.add(points);
}
