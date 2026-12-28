import { DoubleSide, LineSegments, Mesh, SphereGeometry, type IUniform, type Object3D, type Vector3 } from 'three';
import { createGeometry, createMaterial, GLOW_OPTIONS } from '../../../engine/materials';
import noise from '../../../engine/shaders/noise.glsl?raw';
import { fromGalactic, lightYears } from '../../milky-way/coordinates';
import { LANIAKEA_CENTER, LANIAKEA_RADIUS } from '../data/laniakea';
import flowFragmentShader from '../shaders/laniakea-flow.frag.glsl?raw';
import flowVertexShader from '../shaders/laniakea-flow.vert.glsl?raw';
import hullFragmentShader from '../shaders/laniakea-hull.frag.glsl?raw';
import hullVertexShader from '../shaders/laniakea-hull.vert.glsl?raw';
import { CATALOG_STEP } from './nearby-galaxies';

// it fades out slowly and never quite reaches 0
const MIN_SHOWN_SHARE = 0.002;

export interface LaniakeaUniforms extends Record<string, IUniform> {
  readonly laniakeaCenter: { value: Vector3 };
  readonly laniakeaRadius: { value: number };
  readonly laniakeaShare: { value: number };
}

// positions are in catalogue steps
export const createLaniakeaUniforms = (): LaniakeaUniforms => ({
  laniakeaCenter: { value: fromGalactic(...LANIAKEA_CENTER).divideScalar(CATALOG_STEP) },
  laniakeaRadius: { value: lightYears(LANIAKEA_RADIUS) / CATALOG_STEP },
  // 0 hides it, 1 shows it
  laniakeaShare: { value: 0 },
});

// the file has the number of points of each line in front of their positions
function readLines(catalog: ArrayBuffer): { positions: number[]; progresses: number[] } {
  const numbers = new Int16Array(catalog);
  const positions: number[] = [];
  const progresses: number[] = [];
  for (let offset = 0; offset < numbers.length; ) {
    const pointCount = numbers[offset];
    offset += 1;
    for (let point = 0; point < pointCount - 1; point++) {
      positions.push(...numbers.subarray(offset + point * 3, offset + point * 3 + 6));
      progresses.push(point / (pointCount - 1), (point + 1) / (pointCount - 1));
    }
    offset += pointCount * 3;
  }
  return { positions, progresses };
}

export interface Laniakea {
  // center is the middle of the border, relative to the camera target
  update(center: Vector3): void;
}

// Its simplified border in the scene and lines along the pull of the galaxies, whose parent has its origin at the Sun.
export function createLaniakea(
  scene: Object3D,
  aroundSun: Object3D,
  flowCatalog: ArrayBuffer,
  uniforms: LaniakeaUniforms,
): Laniakea {
  const hull = new Mesh(
    new SphereGeometry(1, 96, 64),
    createMaterial(hullVertexShader, noise + hullFragmentShader, uniforms, { ...GLOW_OPTIONS, side: DoubleSide }),
  );
  hull.scale.setScalar(lightYears(LANIAKEA_RADIUS));

  const { positions, progresses } = readLines(flowCatalog);
  const flow = new LineSegments(
    createGeometry({ position: [positions, 3], progress: [progresses, 1] }),
    createMaterial(flowVertexShader, flowFragmentShader, uniforms, GLOW_OPTIONS),
  );
  flow.scale.setScalar(CATALOG_STEP);
  hull.frustumCulled = flow.frustumCulled = false;
  scene.add(hull);
  aroundSun.add(flow);
  return {
    update(center) {
      hull.position.copy(center);
      hull.visible = flow.visible = uniforms.laniakeaShare.value > MIN_SHOWN_SHARE;
    },
  };
}
