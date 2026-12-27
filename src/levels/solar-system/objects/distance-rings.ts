import { Line, Vector3, type Scene } from 'three';
import type { LevelLabel } from '../../../engine/level';
import { addObject, createGeometry, createMaterial, GLOW_OPTIONS } from '../../../engine/materials';
import { SCALE_GLSL, type DisplayScale } from '../display-scale';
import { LIGHT_YEAR_AU } from '../../shared/units';
import fragmentShader from '../shaders/circle.frag.glsl?raw';
import vertexShader from '../shaders/circle.vert.glsl?raw';

interface RingMark {
  readonly radiusAu: number;
  readonly text: string;
}

const SEGMENTS = 256;
// the ring of the nearest star shows once the camera is this many of its radii away
const NEAREST_STAR_VIEW_RADII = 1.7;
// direction from the Sun to the labels: the one of the nearest star at the far side, clear of the controls
const AU_LABEL_DIRECTION = new Vector3(1, 0, 1).normalize();
const NEAREST_STAR_LABEL_DIRECTION = new Vector3(-0.565, 0, -0.825).normalize();
// beyond this distance the labels of planets and AU rings would pile up
export const MAX_LABEL_DISTANCE = 150;

const AU_MARKS: readonly RingMark[] = [1, 2, 5, 10, 20, 30].map((radiusAu) => ({ radiusAu, text: `${radiusAu} AE` }));

const NEAREST_STAR: RingMark = { radiusAu: 4.2465 * LIGHT_YEAR_AU, text: 'Nächster Stern: 4,2 Lichtjahre' };

// circles around the Sun in the ecliptic
export function createDistanceRings(
  scene: Scene,
  scale: DisplayScale,
): { labels: LevelLabel[]; update(origin: Vector3, cameraDistance: number): void } {
  const positions: number[] = [];
  for (let i = 0; i <= SEGMENTS; i++) {
    const angle = (i / (SEGMENTS / 2)) * Math.PI;
    positions.push(Math.cos(angle), 0, Math.sin(angle));
  }
  const geometry = createGeometry({ position: [positions, 3] });

  const createRing = ({ radiusAu, text }: RingMark, labelDirection: Vector3) => {
    const uniforms = { ...scale.uniforms, r: { value: radiusAu } };
    const material = createMaterial(SCALE_GLSL + vertexShader, fragmentShader, uniforms, GLOW_OPTIONS);
    const line = addObject(scene, new Line(geometry, material));
    const label: LevelLabel = {
      text,
      width: text.length * 6.5 + 14,
      targetId: null,
      className: 'scale-mark',
      position: new Vector3(),
      radius: 0,
      isVisible: false,
    };
    return { radiusAu, line, label, labelPositionAu: labelDirection.clone().multiplyScalar(radiusAu) };
  };
  const auRings = AU_MARKS.map((mark) => createRing(mark, AU_LABEL_DIRECTION));
  const nearestStarRing = createRing(NEAREST_STAR, NEAREST_STAR_LABEL_DIRECTION);
  const allRings = [...auRings, nearestStarRing];

  return {
    labels: allRings.map((ring) => ring.label),
    update(origin, cameraDistance) {
      // AU rings and their labels fade in with the 2D view
      for (const { line, label } of auRings) {
        line.visible = scale.flatness > 0.3;
        label.isVisible = scale.flatness > 0.6 && cameraDistance < MAX_LABEL_DISTANCE;
      }
      // true distances would put it far out of reach
      const { radiusAu, line, label } = nearestStarRing;
      line.visible = label.isVisible =
        scale.logAmount === 1 && cameraDistance > scale.distance(radiusAu) * NEAREST_STAR_VIEW_RADII;
      for (const { label, labelPositionAu } of allRings) {
        label.position.copy(scale.place(labelPositionAu)).sub(origin);
      }
    },
  };
}
