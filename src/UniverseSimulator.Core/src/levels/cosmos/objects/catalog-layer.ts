import { Color, Points, type BufferGeometry, type IUniform, type Object3D } from 'three';
import { createMaterial, GLOW_OPTIONS } from '../../../engine/materials';
import fragmentShader from '../../milky-way/shaders/round-point.frag.glsl?raw';

// how fast it appears once it is loaded, per second
const FADE_RATE = 2;
const MIN_SHOWN_VISIBILITY = 0.005;

export interface CatalogLayer {
  setVisibility(visibility: number): void;
}

interface CatalogLayerOptions {
  readonly geometry: BufferGeometry;
  readonly vertexShader: string;
  // the size of one step of the positions in the scene
  readonly step: number;
  // by the name of the uniform
  readonly colors: Record<string, string>;
  readonly brightness: number;
}

// Points from a catalogue file. The parent has its origin at the Sun.
export function createCatalogLayer(
  parent: Object3D,
  { geometry, vertexShader, step, colors, brightness }: CatalogLayerOptions,
): CatalogLayer {
  const visibility = { value: 0 };
  const uniforms: Record<string, IUniform> = { visibility };
  for (const [name, color] of Object.entries(colors)) {
    // the renderer writes colours as they are
    uniforms[name] = { value: new Color().setStyle(color, 'srgb-linear') };
  }
  const points = new Points(geometry, createMaterial(vertexShader, fragmentShader, uniforms, GLOW_OPTIONS));
  points.scale.setScalar(step);
  points.frustumCulled = false;
  parent.add(points);
  return {
    setVisibility(value) {
      visibility.value = value * brightness;
      points.visible = value > 0;
    },
  };
}

export interface LazyLayers {
  update(cameraDistance: number, visibility: number, deltaSeconds: number): void;
}

// Layers that are large and only needed from a camera distance on, so nothing waits for them.
export function createLazyLayers(minDistance: number, load: () => Promise<readonly CatalogLayer[]>): LazyLayers {
  let layers: readonly CatalogLayer[] = [];
  let shown = 0;
  let loading: 'none' | 'requested' | 'failed' = 'none';

  async function request(): Promise<void> {
    loading = 'requested';
    try {
      layers = await load();
    } catch (error) {
      // tried again the next time the camera gets there
      loading = 'failed';
      console.error(error);
    }
  }

  return {
    update(cameraDistance, visibility, deltaSeconds) {
      const isNeeded = cameraDistance > minDistance;
      if (!isNeeded && loading === 'failed') loading = 'none';
      if (isNeeded && loading === 'none') void request();
      if (!layers.length) return;
      shown += ((isNeeded ? visibility : 0) - shown) * (1 - Math.exp(-FADE_RATE * deltaSeconds));
      for (const layer of layers) layer.setVisibility(shown < MIN_SHOWN_VISIBILITY ? 0 : shown);
    },
  };
}
