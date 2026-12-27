import { Points, type Scene } from 'three';
import { addObject, createGeometry, createMaterial, GLOW_OPTIONS } from '../../../engine/materials';
import { DAY_MS, gaussianRandom } from '../../../engine/math';
import { SCALE_GLSL, type DisplayScale } from '../display-scale';
import fragmentShader from '../shaders/asteroid-belts.frag.glsl?raw';
import vertexShader from '../shaders/asteroid-belts.vert.glsl?raw';

const ASTEROID_COUNT = 13000;
// asteroids after this index form the Kuiper belt
const FIRST_KUIPER_OBJECT = 9000;
// Kirkwood gaps in AU
const GAPS = [2.5, 2.82, 2.95];

// illustrative asteroid and Kuiper belts, returns the update for the current time
export function createAsteroidBelts(scene: Scene, scaleUniforms: DisplayScale['uniforms']): (timeMs: number, isShown: boolean) => void {
  const random = Math.random;
  const elements: number[] = [];
  const offsets: number[] = [];
  for (let i = 0; i < ASTEROID_COUNT; i++) {
    const isKuiper = i >= FIRST_KUIPER_OBJECT;
    let semiMajorAxis: number;
    do semiMajorAxis = isKuiper ? 39 + random() * 9 : 2.08 + random() * 1.22;
    while (!isKuiper && GAPS.some((gap) => Math.abs(semiMajorAxis - gap) < 0.03));
    elements.push(semiMajorAxis, random() * (isKuiper ? 0.1 : 0.16), random() * 6.283);
    offsets.push(gaussianRandom() * 0.2, random() * 6.283, isKuiper ? 0.55 : 1, random());
  }

  const day = { value: 0 };
  const geometry = createGeometry({ position: [elements, 3], o: [offsets, 4] });
  const material = createMaterial(SCALE_GLSL + vertexShader, fragmentShader, { ...scaleUniforms, day }, GLOW_OPTIONS);
  const belts = addObject(scene, new Points(geometry, material));

  return (timeMs, isShown) => {
    belts.visible = isShown;
    day.value = (timeMs - Date.UTC(2000, 0, 1)) / DAY_MS;
  };
}
