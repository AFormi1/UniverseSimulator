import { BufferAttribute, BufferGeometry, Color, Points, type Object3D } from 'three';
import { createMaterial, GLOW_OPTIONS } from '../../../engine/materials';
import { lightYears } from '../../milky-way/coordinates';
import fragmentShader from '../../milky-way/shaders/round-point.frag.glsl?raw';
import vertexShader from '../shaders/cosmic-web.vert.glsl?raw';

// the files hold whole steps of this size, see scripts/prepare-cosmic-web.mjs
const CATALOG_STEP = lightYears(100000);
// Int16 position and crowding
const BYTES_PER_GALAXY = 7;

interface WebLook {
  // of lonely galaxies and of those in the middle of a crowd
  readonly threadColor: string;
  readonly knotColor: string;
  readonly brightness: number;
}

export const MEASURED_LOOK: WebLook = { threadColor: '#4f7dff', knotColor: '#ffd9a0', brightness: 1 };
export const FILLING_LOOK: WebLook = { threadColor: '#4a3a78', knotColor: '#9a78c8', brightness: 0.55 };

export interface CosmicWeb {
  setVisibility(visibility: number): void;
}

// Galaxies far beyond our neighbourhood. The parent has its origin at the Sun.
export function createCosmicWeb(
  parent: Object3D,
  catalog: ArrayBuffer,
  { threadColor, knotColor, brightness }: WebLook,
): CosmicWeb {
  const count = catalog.byteLength / BYTES_PER_GALAXY;
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Int16Array(catalog, 0, count * 3), 3));
  geometry.setAttribute('crowding', new BufferAttribute(new Uint8Array(catalog, count * 6, count), 1, true));

  const visibility = { value: 0 };
  // the renderer writes colours as they are
  const toUniform = (color: string) => ({ value: new Color().setStyle(color, 'srgb-linear') });
  const uniforms = { visibility, threadColor: toUniform(threadColor), knotColor: toUniform(knotColor) };
  const points = new Points(geometry, createMaterial(vertexShader, fragmentShader, uniforms, GLOW_OPTIONS));
  points.scale.setScalar(CATALOG_STEP);
  points.frustumCulled = false;
  parent.add(points);
  return {
    setVisibility(value) {
      visibility.value = value * brightness;
      points.visible = value > 0;
    },
  };
}
