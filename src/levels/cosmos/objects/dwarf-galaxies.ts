import { MathUtils, Points, type Object3D } from 'three';
import { createGeometry, createMaterial, GLOW_OPTIONS } from '../../../engine/materials';
import { fromCatalog, lightYears, type CatalogPosition } from '../../milky-way/coordinates';
import fragmentShader from '../../milky-way/shaders/round-point.frag.glsl?raw';
import vertexShader from '../shaders/dwarf-galaxies.vert.glsl?raw';

// written by scripts/prepare-cosmos-data.mjs, the radius is in light-years
export type CatalogDwarfGalaxy = readonly [
  ...CatalogPosition,
  halfLightRadius: number,
  magnitude: number,
  hasGas: 0 | 1,
  isNearMilkyWay: 0 | 1,
];

const BLUE_WITH_GAS = [0.66, 0.8, 1];
const YELLOW_WITHOUT_GAS = [1, 0.83, 0.62];
const FAINT_MAGNITUDE = -2;
const BRIGHT_MAGNITUDE = -18;

// the parent has its origin at the Sun
export function createDwarfGalaxies(parent: Object3D, galaxies: readonly CatalogDwarfGalaxy[]): void {
  const positions: number[] = [];
  const colors: number[] = [];
  const radii: number[] = [];
  const luminosities: number[] = [];
  for (const galaxy of galaxies) {
    const [, , , halfLightRadius, magnitude, hasGas] = galaxy;
    positions.push(...fromCatalog(galaxy));
    colors.push(...(hasGas ? BLUE_WITH_GAS : YELLOW_WITHOUT_GAS));
    radii.push(lightYears(halfLightRadius));
    luminosities.push(MathUtils.clamp(MathUtils.inverseLerp(FAINT_MAGNITUDE, BRIGHT_MAGNITUDE, magnitude), 0, 1));
  }
  const geometry = createGeometry({
    position: [positions, 3],
    c: [colors, 3],
    radius: [radii, 1],
    luminosity: [luminosities, 1],
  });
  const points = new Points(geometry, createMaterial(vertexShader, fragmentShader, {}, GLOW_OPTIONS));
  points.frustumCulled = false;
  parent.add(points);
}
