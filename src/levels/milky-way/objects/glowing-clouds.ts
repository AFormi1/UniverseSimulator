import { Points, type Object3D } from 'three';
import { createGeometry, createMaterial, GLOW_OPTIONS } from '../../../engine/materials';
import { gaussianRandom } from '../../../engine/math';
import { fromCatalog, SUN_POSITION, type CatalogPosition } from '../coordinates';
import { MAP_RADIUS, type GalaxyMap } from '../galaxy-map';
import farDimming from '../shaders/far-dimming.glsl?raw';
import fragmentShader from '../shaders/glowing-clouds.frag.glsl?raw';
import vertexShader from '../shaders/glowing-clouds.vert.glsl?raw';

const ILLUSTRATIVE_CLOUD_COUNT = 600;

// pink hydrogen clouds where stars are born: the measured ones and more along the rest of the arms
export function createGlowingClouds(
  parent: Object3D,
  map: GalaxyMap,
  starFormingRegions: readonly CatalogPosition[],
  viewHeight: { value: number },
): void {
  const random = Math.random;
  const positions: number[] = [];
  const sizes: number[] = [];
  const addCloud = (x: number, y: number, z: number): void => {
    positions.push(x, y, z);
    sizes.push(0.12 + 0.4 * Math.pow(random(), 3));
  };
  for (const region of starFormingRegions) addCloud(...fromCatalog(region).add(SUN_POSITION).toArray());
  for (let count = 0; count < ILLUSTRATIVE_CLOUD_COUNT; ) {
    const x = (random() * 2 - 1) * MAP_RADIUS;
    const z = (random() * 2 - 1) * MAP_RADIUS;
    if (random() * 0.8 > map.at(x, z).young ** 2) continue;
    addCloud(x, gaussianRandom() * 0.15, z);
    count++;
  }

  const geometry = createGeometry({ position: [positions, 3], s: [sizes, 1] });
  const points = new Points(geometry, createMaterial(farDimming + vertexShader, fragmentShader, { viewHeight }, GLOW_OPTIONS));
  points.frustumCulled = false;
  parent.add(points);
}
