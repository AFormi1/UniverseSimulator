import { MathUtils, Points, Vector3, type Scene } from 'three';
import type { LevelFrame } from '../../../engine/level';
import { addObject, createGeometry, createMaterial, GLOW_OPTIONS } from '../../../engine/materials';
import { DEG_TO_RAD } from '../../../engine/math';
import { OORT_CLOUD } from '../data/zones';
import { DisplayScale, SCALE_GLSL } from '../display-scale';
import fragmentShader from '../shaders/oort-cloud.frag.glsl?raw';
import vertexShader from '../shaders/oort-cloud.vert.glsl?raw';

const POINT_COUNT = 16000;
// radii of the view between which the cloud appears, the planets fill a view of 30
const HIDDEN_VIEW_RADIUS = 36;
const SHOWN_VIEW_RADIUS = 60;
const HIGHLIGHT = 1.8;

// Illustrative, nobody has seen it yet. Returns the update, which tells whether the cloud is there.
export function createOortCloud(scene: Scene, scale: DisplayScale): (frame: LevelFrame) => boolean {
  const positions: number[] = [];
  const brightnesses: number[] = [];
  const innerRadius = scale.distance(OORT_CLOUD.innerAu);
  const outerRadius = scale.distance(OORT_CLOUD.outerAu);
  for (let i = 0; i < POINT_COUNT; i++) {
    // evenly spread on the logarithmic scale, the only one it is shown at
    const depth = Math.random();
    const radiusAu = DisplayScale.radiusAuAt(innerRadius + (outerRadius - innerRadius) * depth);
    positions.push(...new Vector3().randomDirection().multiplyScalar(radiusAu).toArray());
    // thins out at both edges
    brightnesses.push(Math.random() * Math.sin(Math.PI * (0.1 + 0.8 * depth)));
  }
  const opacity = { value: 0 };
  const geometry = createGeometry({ position: [positions, 3], brightness: [brightnesses, 1] });
  const material = createMaterial(SCALE_GLSL + vertexShader, fragmentShader, { ...scale.uniforms, opacity }, GLOW_OPTIONS);
  const cloud = addObject(scene, new Points(geometry, material));

  return ({ camera, cameraDistance, focusId, isTargetFocused }) => {
    const viewRadius = cameraDistance * Math.tan((camera.fov / 2) * DEG_TO_RAD) * Math.min(1, camera.aspect);
    const highlight = isTargetFocused && focusId === OORT_CLOUD.id ? HIGHLIGHT : 1;
    opacity.value =
      scale.logAmount === 1 ? highlight * MathUtils.smoothstep(viewRadius, HIDDEN_VIEW_RADIUS, SHOWN_VIEW_RADIUS) : 0;
    cloud.visible = opacity.value > 0;
    return cloud.visible;
  };
}
