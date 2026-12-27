import { DoubleSide, LinearFilter, Mesh, SphereGeometry, TextureLoader, type Object3D, type Texture, type Vector3 } from 'three';
import { createMaterial, GLOW_OPTIONS } from '../../../engine/materials';
import { lightYears } from '../../milky-way/coordinates';
import { BACKGROUND_RADIUS } from '../data/distant-objects';
import fragmentShader from '../shaders/background-radiation.frag.glsl?raw';
import vertexShader from '../shaders/laniakea-hull.vert.glsl?raw';
import mapUrl from '../textures/planck-cmb.jpg';

// within what the camera draws when it looks around from a place
const INSIDE_RADIUS = 1000;
// how fast it changes, per second
const FADE_RATE = 2.5;
const MIN_SHOWN_VISIBILITY = 0.004;

export interface BackgroundRadiation {
  // center is the place of the Sun, relative to the camera target
  update(center: Vector3, visibility: number, isInside: boolean, deltaSeconds: number): void;
}

// The oldest light, all around us at the edge of what can be seen.
export function createBackgroundRadiation(scene: Object3D): BackgroundRadiation {
  const map: { value: Texture | null } = { value: null };
  const shown = { value: 0 };
  let isRequested = false;
  const shell = new Mesh(
    new SphereGeometry(1, 128, 96),
    createMaterial(vertexShader, fragmentShader, { map, visibility: shown }, { ...GLOW_OPTIONS, side: DoubleSide }),
  );
  shell.frustumCulled = false;
  scene.add(shell);

  function load(): void {
    isRequested = true;
    new TextureLoader().load(
      mapUrl,
      (texture) => {
        // smaller versions would show a seam where the map ends
        texture.generateMipmaps = false;
        texture.minFilter = LinearFilter;
        map.value = texture;
      },
      undefined,
      (error) => console.error(error),
    );
  }

  return {
    update(center, visibility, isInside, deltaSeconds) {
      if (visibility > 0 && !isRequested) load();
      if (map.value) shown.value += (visibility - shown.value) * (1 - Math.exp(-FADE_RATE * deltaSeconds));
      shell.visible = shown.value > MIN_SHOWN_VISIBILITY;
      shell.scale.setScalar(isInside ? INSIDE_RADIUS : lightYears(BACKGROUND_RADIUS));
      if (isInside) shell.position.set(0, 0, 0);
      else shell.position.copy(center);
    },
  };
}
