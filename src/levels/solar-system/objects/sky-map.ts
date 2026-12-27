import { LineSegments, Vector3, type Scene } from 'three';
import type { LevelLabel } from '../../../engine/level';
import { addObject, createGeometry, createMaterial, GLOW_OPTIONS } from '../../../engine/materials';
import { DEG_TO_RAD } from '../../../engine/math';
import { BRIGHT_STAR_NAMES } from '../data/bright-star-names';
import constellationsText from '../data/constellations.json?raw';
import { toEcliptic } from '../ephemeris';
import fragmentShader from '../shaders/constellation.frag.glsl?raw';
import vertexShader from '../shaders/constellation.vert.glsl?raw';
import { createSkyLabel } from './sky-label';

type SkyPoint = [rightAscensionDeg: number, declinationDeg: number];

interface Constellation {
  readonly name: string;
  readonly center: SkyPoint;
  readonly lines: SkyPoint[][];
}

const SKY_RADIUS = 1e3;
// straight lines have to bend with the projection of the sky
const STEPS_PER_LINE = 6;

function skyDirection([rightAscensionDeg, declinationDeg]: SkyPoint): Vector3 {
  const rightAscension = rightAscensionDeg * DEG_TO_RAD;
  const declination = declinationDeg * DEG_TO_RAD;
  return toEcliptic({
    x: Math.cos(declination) * Math.cos(rightAscension),
    y: Math.cos(declination) * Math.sin(rightAscension),
    z: Math.sin(declination),
  });
}

function linePositions(constellations: readonly Constellation[]): number[] {
  const positions: number[] = [];
  for (const line of constellations.flatMap(({ lines }) => lines)) {
    const corners = line.map(skyDirection);
    for (let i = 1; i < corners.length; i++) {
      const pointAt = (step: number) =>
        corners[i - 1].clone().lerp(corners[i], step / STEPS_PER_LINE).setLength(SKY_RADIUS).toArray();
      for (let step = 0; step < STEPS_PER_LINE; step++) positions.push(...pointAt(step), ...pointAt(step + 1));
    }
  }
  return positions;
}

export interface SkyMap {
  readonly labels: readonly LevelLabel[];
  // up is null where no ground hides a part of the sky
  update(isShown: boolean, up: Vector3 | null): void;
}

// lines and names of the constellations and names of the brightest stars, as seen from within the solar system
export function createSkyMap(scene: Scene): SkyMap {
  const constellations = JSON.parse(constellationsText) as Constellation[];
  const geometry = createGeometry({ position: [linePositions(constellations), 3] });
  const material = createMaterial(vertexShader, fragmentShader, {}, { ...GLOW_OPTIONS, depthTest: false });
  const lines = addObject(scene, new LineSegments(geometry, material));
  lines.renderOrder = -1;
  const createLabel = (text: string, className: string, point: SkyPoint): LevelLabel =>
    createSkyLabel(text, className, skyDirection(point).multiplyScalar(SKY_RADIUS));
  // where they overlap the stars win
  const labels = [
    ...BRIGHT_STAR_NAMES.map(([name, ...point]) => createLabel(name, 'star-name', point)),
    ...constellations.map(({ name, center }) => createLabel(name, 'constellation', center)),
  ];

  return {
    labels,
    update(isShown, up) {
      lines.visible = isShown;
      for (const label of labels) label.isVisible = isShown && (!up || label.position.dot(up) > 0);
    },
  };
}
