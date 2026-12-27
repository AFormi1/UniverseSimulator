import { BufferAttribute, BufferGeometry, Points, type IUniform, type Object3D } from 'three';
import { createMaterial, GLOW_OPTIONS } from '../../../engine/materials';
import { lightYears } from '../../milky-way/coordinates';
import fragmentShader from '../../milky-way/shaders/round-point.frag.glsl?raw';
import vertexShader from '../shaders/nearby-galaxies.vert.glsl?raw';
import type { LaniakeaUniforms } from './laniakea';

// the files hold whole steps of this size, see scripts/prepare-cosmos-data.mjs
export const CATALOG_STEP = lightYears(40000);
// Int16 position, luminosity and density
const BYTES_PER_GALAXY = 8;

export interface NearbyGalaxies {
  setVisibility(visibility: number): void;
}

// All bright galaxies in the wider neighbourhood, as a net of threads and knots. The parent has its origin at the Sun.
export function createNearbyGalaxies(
  parent: Object3D,
  catalog: ArrayBuffer,
  laniakeaUniforms: LaniakeaUniforms,
): NearbyGalaxies {
  const count = catalog.byteLength / BYTES_PER_GALAXY;
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Int16Array(catalog, 0, count * 3), 3));
  geometry.setAttribute('luminosity', new BufferAttribute(new Uint8Array(catalog, count * 6, count), 1, true));
  geometry.setAttribute('density', new BufferAttribute(new Uint8Array(catalog, count * 7, count), 1, true));

  const visibility = { value: 1 };
  // the soft light around the points joins them to threads
  const createLayer = (isGlow: boolean): Points => {
    const uniforms: Record<string, IUniform> = { ...laniakeaUniforms, visibility, isGlow: { value: isGlow } };
    const points = new Points(geometry, createMaterial(vertexShader, fragmentShader, uniforms, GLOW_OPTIONS));
    points.scale.setScalar(CATALOG_STEP);
    points.frustumCulled = false;
    parent.add(points);
    return points;
  };
  const layers = [createLayer(true), createLayer(false)];
  return {
    setVisibility(value) {
      visibility.value = value;
      for (const layer of layers) layer.visible = value > 0;
    },
  };
}
