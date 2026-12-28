import { DoubleSide, Group, Mesh, PlaneGeometry, Points, Quaternion, Vector3, type Object3D } from 'three';
import { createGeometry, createMaterial, GLOW_OPTIONS } from '../../../engine/materials';
import { DEG_TO_RAD, gaussianRandom, mix } from '../../../engine/math';
import noise from '../../../engine/shaders/noise.glsl?raw';
import { fromCatalog, lightYears } from '../../milky-way/coordinates';
import { createLandmarkMesh } from '../../milky-way/objects/landmark-mesh';
import farDimming from '../../milky-way/shaders/far-dimming.glsl?raw';
import pointFragmentShader from '../../milky-way/shaders/round-point.frag.glsl?raw';
import type { SpiralDisc } from '../data/galaxies';
import discFragmentShader from '../shaders/spiral-disc.frag.glsl?raw';
import discVertexShader from '../shaders/spiral-disc.vert.glsl?raw';
import starVertexShader from '../shaders/spiral-stars.vert.glsl?raw';

const STAR_COUNT = 14000;
// as shares of the radius
const SCALE_LENGTH = 0.2;
const THICKNESS = 0.012;
const Y_AXIS = new Vector3(0, 1, 0);

export interface SpiralGalaxy {
  // rotation in radians since today
  update(position: Vector3, rotation: number): void;
  setVisibility(visibility: number): void;
}

// single stars above and below the disc, which has no thickness of its own
function createStars(visibility: { value: number }): Points {
  const random = Math.random;
  const positions: number[] = [];
  const colors: number[] = [];
  for (let count = 0; count < STAR_COUNT; ) {
    // exponential disc, 1 - random() is never 0
    const radius = -Math.log((1 - random()) * (1 - random())) * SCALE_LENGTH;
    if (radius > 1) continue;
    const angle = random() * 2 * Math.PI;
    positions.push(Math.cos(angle) * radius, gaussianRandom() * THICKNESS, Math.sin(angle) * radius);
    // the outer parts are younger and bluer
    const youth = Math.min(1, radius * 1.3);
    const brightness = 0.2 + 0.8 * Math.pow(random(), 4);
    colors.push(mix(1, 0.62, youth) * brightness, 0.8 * brightness, mix(0.55, 1, youth) * brightness);
    count++;
  }
  const geometry = createGeometry({ position: [positions, 3], c: [colors, 3] });
  const material = createMaterial(farDimming + starVertexShader, pointFragmentShader, { visibility }, GLOW_OPTIONS);
  return new Points(geometry, material);
}

// Size and orientation are measured, the arms and clouds are made up.
export function createSpiralGalaxy(
  parent: Object3D,
  { radius, color, disc }: { readonly radius: number; readonly color: string; readonly disc: SpiralDisc },
  seed: number,
): SpiralGalaxy {
  const visibility = { value: 1 };
  const uniforms = {
    armCount: { value: disc.armCount },
    pitchTangent: { value: Math.tan(disc.pitchDeg * DEG_TO_RAD) },
    ringStrength: { value: disc.ringStrength },
    ringRadius: { value: disc.ringRadius },
    seed: { value: seed * 7.3 },
    visibility,
  };
  const picture = new Mesh(
    new PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
    createMaterial(discVertexShader, noise + discFragmentShader, uniforms, { ...GLOW_OPTIONS, side: DoubleSide }),
  );
  const galaxy = new Group();
  galaxy.scale.setScalar(lightYears(radius));
  for (const part of [picture, createStars(visibility)]) {
    part.frustumCulled = false;
    galaxy.add(part);
  }
  parent.add(galaxy);
  const bulge = createLandmarkMesh(
    parent,
    { radius: lightYears(disc.bulgeRadius), look: 'elliptical', color },
    new Vector3(),
    seed,
  );
  const tilt = new Quaternion().setFromUnitVectors(Y_AXIS, fromCatalog(disc.spinAxis).normalize());
  const spin = new Quaternion();

  return {
    update(position, rotation) {
      galaxy.position.copy(position);
      galaxy.quaternion.copy(tilt).multiply(spin.setFromAxisAngle(Y_AXIS, rotation));
      bulge.setPosition(position);
    },
    setVisibility(value) {
      visibility.value = value;
      galaxy.visible = value > 0;
      bulge.setVisibility(value);
    },
  };
}
