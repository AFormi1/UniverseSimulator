import { MathUtils, Points, type Object3D } from 'three';
import { createGeometry, createMaterial, GLOW_OPTIONS } from '../../../engine/materials';
import { gaussianRandom } from '../../../engine/math';
import { MAP_RADIUS, type GalaxyMap } from '../galaxy-map';
import farDimming from '../shaders/far-dimming.glsl?raw';
import fragmentShader from '../shaders/round-point.frag.glsl?raw';
import vertexShader from '../shaders/star-dust.vert.glsl?raw';

const DISC_STAR_COUNT = 90000;
const BULGE_STAR_COUNT = 5000;

// illustrative single stars that give the haze its grain, returns how to set the share of an edge-on view
export function createStarDust(parent: Object3D, map: GalaxyMap): (edgeOn: number) => void {
  const random = Math.random;
  const positions: number[] = [];
  const colors: number[] = [];
  const addStar = (x: number, y: number, z: number, youth: number): void => {
    positions.push(x, y, z);
    const brightness = 0.2 + 0.8 * Math.pow(random(), 5);
    const { lerp } = MathUtils;
    colors.push(lerp(1, 0.66, youth) * brightness, lerp(0.8, 0.8, youth) * brightness, lerp(0.58, 1, youth) * brightness);
  };

  for (let count = 0; count < DISC_STAR_COUNT; ) {
    const x = (random() * 2 - 1) * MAP_RADIUS;
    const z = (random() * 2 - 1) * MAP_RADIUS;
    const { old, young, dust } = map.at(x, z);
    if (random() > (old * 0.8 + young * 0.9 + 0.004) * (1 - 0.6 * dust)) continue;
    const isYoung = random() * (old * 0.8 + young) < young;
    // exponential in height, young stars stay closer to the plane
    const height = -Math.log(1 - random()) * (isYoung ? 0.3 : 0.9) * (random() < 0.5 ? -1 : 1);
    addStar(x, height, z, isYoung ? 1 : 0.15 * random());
    count++;
  }
  for (let i = 0; i < BULGE_STAR_COUNT; i++) {
    addStar(gaussianRandom() * 5, gaussianRandom() * 2.4, gaussianRandom() * 4, 0);
  }

  const geometry = createGeometry({ position: [positions, 3], c: [colors, 3] });
  const edgeOn = { value: 0 };
  const points = new Points(geometry, createMaterial(farDimming + vertexShader, fragmentShader, { edgeOn }, GLOW_OPTIONS));
  points.frustumCulled = false;
  parent.add(points);
  return (value) => {
    edgeOn.value = value;
  };
}
