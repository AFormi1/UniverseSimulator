import { Points, Vector3, type Scene } from 'three';
import { addObject, createGeometry, createMaterial, GLOW_OPTIONS } from '../../../engine/materials';
import { gaussianRandom } from '../../../engine/math';
import brightStarsUrl from '../../shared/bright-stars.json?url';
import fragmentShader from '../shaders/star-field.frag.glsl?raw';
import vertexShader from '../shaders/star-field.vert.glsl?raw';

// position in light years along the galactic axes, apparent magnitude, color index B-V, Hipparcos number
type CatalogStar = [x: number, y: number, z: number, magnitude: number, colorIndex: number, hipparcosId: number];

const BAND_STAR_COUNT = 4800;
const SKY_RADIUS = 1e3;

// galactic axes in the scene: to the north pole of the galaxy, in the direction of its rotation, to its center
const GALACTIC_POLE = new Vector3(-0.86767, 0.49715, 0.00035).normalize();
const GALACTIC_ROTATION = GALACTIC_POLE.clone().cross(new Vector3(-0.05488, -0.09648, 0.99382)).normalize();
const GALACTIC_CENTER = GALACTIC_ROTATION.clone().cross(GALACTIC_POLE);

class StarList {
  private readonly positions: number[] = [];
  private readonly brightnesses: number[] = [];
  private readonly colors: number[] = [];

  add(towardsCenter: number, inRotation: number, towardsPole: number, brightness: number, color: number[]): void {
    const direction = new Vector3()
      .addScaledVector(GALACTIC_CENTER, towardsCenter)
      .addScaledVector(GALACTIC_ROTATION, inRotation)
      .addScaledVector(GALACTIC_POLE, towardsPole)
      .setLength(SKY_RADIUS);
    this.positions.push(direction.x, direction.y, direction.z);
    this.brightnesses.push(brightness);
    this.colors.push(...color);
  }

  addTo(scene: Scene): void {
    const geometry = createGeometry({
      position: [this.positions, 3],
      m: [this.brightnesses, 1],
      c: [this.colors, 3],
    });
    const material = createMaterial(vertexShader, fragmentShader, {}, GLOW_OPTIONS);
    const stars = addObject(scene, new Points(geometry, material));
    // the sky is painted first and everything else on top of it
    stars.renderOrder = -1;
    material.depthTest = false;
    material.transparent = false;
  }
}

// from blue over white to orange
function starColor(colorIndex: number): number[] {
  const warmth = Math.min(1, Math.max(0, (colorIndex + 0.2) / 1.9));
  return [Math.min(1, 0.72 + 0.6 * warmth), 0.84 + 0.12 * Math.sin(Math.PI * warmth) - 0.12 * warmth, 1 - 0.5 * warmth];
}

// less contrast than in reality, where the brightest star outshines the faintest 1500 times
const starBrightness = (magnitude: number): number => 0.26 * 10 ** (0.17 * (6.5 - magnitude));

async function addCatalogStars(scene: Scene): Promise<void> {
  const response = await fetch(brightStarsUrl);
  if (!response.ok) throw new Error(`Star catalog could not be loaded: ${response.status}`);
  const stars = new StarList();
  for (const [x, y, z, magnitude, colorIndex] of (await response.json()) as CatalogStar[]) {
    stars.add(x, y, z, starBrightness(magnitude), starColor(colorIndex));
  }
  stars.addTo(scene);
}

// faint illustrative stars that form the band of the Milky Way
function addBandStars(scene: Scene): void {
  const stars = new StarList();
  for (let i = 0; i < BAND_STAR_COUNT; i++) {
    const longitude = Math.random() * 2 * Math.PI;
    const height = gaussianRandom() * 0.13;
    const brightness = 0.2 + Math.random() * 0.25;
    stars.add(Math.cos(longitude), Math.sin(longitude), height, brightness, starColor(Math.random()));
  }
  stars.addTo(scene);
}

export function createStarField(scene: Scene): void {
  addBandStars(scene);
  // the app works without the real stars too
  addCatalogStars(scene).catch(console.error);
}
