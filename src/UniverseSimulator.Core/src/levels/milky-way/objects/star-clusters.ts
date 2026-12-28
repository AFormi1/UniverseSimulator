import { Points, type Object3D } from 'three';
import { createGeometry, createMaterial, GLOW_OPTIONS } from '../../../engine/materials';
import type { Catalogs } from '../catalogs';
import { fromCatalog, type CatalogPosition } from '../coordinates';
import farDimming from '../shaders/far-dimming.glsl?raw';
import fragmentShader from '../shaders/round-point.frag.glsl?raw';
import vertexShader from '../shaders/star-clusters.vert.glsl?raw';

const OPEN_CLUSTER = { color: [0.62, 0.78, 1], pixels: 2.2 };
const GLOBULAR_CLUSTER = { color: [1, 0.8, 0.5], pixels: 4.5 };

// measured clusters, the parent has its origin at the Sun
export function createStarClusters(parent: Object3D, { openClusters, globularClusters }: Catalogs): void {
  const positions: number[] = [];
  const colors: number[] = [];
  const sizes: number[] = [];
  const addClusters = (clusters: readonly CatalogPosition[], { color, pixels }: typeof OPEN_CLUSTER): void => {
    for (const cluster of clusters) {
      positions.push(...fromCatalog(cluster));
      colors.push(...color);
      sizes.push(pixels);
    }
  };
  addClusters(openClusters, OPEN_CLUSTER);
  addClusters(globularClusters, GLOBULAR_CLUSTER);

  const geometry = createGeometry({ position: [positions, 3], c: [colors, 3], s: [sizes, 1] });
  const points = new Points(geometry, createMaterial(farDimming + vertexShader, fragmentShader, {}, GLOW_OPTIONS));
  points.frustumCulled = false;
  parent.add(points);
}
