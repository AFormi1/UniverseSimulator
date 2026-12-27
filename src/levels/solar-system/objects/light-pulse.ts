import { DoubleSide, Mesh, type Scene, type SphereGeometry, type Vector3 } from 'three';
import { addObject, createMaterial, GLOW_OPTIONS } from '../../../engine/materials';
import { formatDuration } from '../../../ui/format';
import type { BodyState } from '../body-state';
import type { DisplayScale } from '../display-scale';
import { LIGHT_SECONDS_PER_AU } from '../ephemeris';
import fragmentShader from '../shaders/light-bubble.frag.glsl?raw';
import vertexShader from '../shaders/surface.vert.glsl?raw';
import { createCircle } from './distance-rings';

// the flash is over once it has passed all planets
const MAX_RADIUS_AU = 32;

export interface LightPulse {
  start(timeMs: number): void;
  stop(): void;
  update(timeMs: number, sunPosition: Vector3, notify: (message: string) => void): void;
}

export function createLightPulse(
  scene: Scene,
  scale: DisplayScale,
  sphere: SphereGeometry,
  states: ReadonlyMap<string, BodyState>,
): LightPulse {
  const wave = createCircle(scene, scale.uniforms, 1, 1, 0xffe2b0);
  const material = createMaterial(vertexShader, fragmentShader, {}, { ...GLOW_OPTIONS, side: DoubleSide });
  const bubble = addObject(scene, new Mesh(sphere, material));
  const reached = new Set<string>();
  let startMs: number | null = null;

  return {
    start(timeMs) {
      startMs = timeMs;
      reached.clear();
    },

    stop() {
      startMs = null;
    },

    update(timeMs, sunPosition, notify) {
      if (startMs === null) {
        wave.line.visible = bubble.visible = false;
        return;
      }
      const radiusAu = (timeMs - startMs) / 1e3 / LIGHT_SECONDS_PER_AU;
      wave.line.visible = bubble.visible = radiusAu > 0;
      wave.radius.value = radiusAu;
      const radius = scale.distance(radiusAu);
      bubble.position.copy(sunPosition);
      bubble.scale.set(radius, radius * (1 - scale.flatness) + 1e-6, radius);
      for (const { body, au } of states.values()) {
        if (body.orbit.source !== 'planet' || reached.has(body.id) || radiusAu <= au.length()) continue;
        reached.add(body.id);
        const duration = formatDuration(au.length() * LIGHT_SECONDS_PER_AU);
        notify(`Das Licht erreicht ${body.article ?? 'den'} ${body.name} nach ${duration}`);
      }
      if (radiusAu > MAX_RADIUS_AU || radiusAu < 0) startMs = null;
    },
  };
}
