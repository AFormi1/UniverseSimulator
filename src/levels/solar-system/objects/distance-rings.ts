import { Color, Line, Vector3, type Scene } from 'three';
import type { LevelLabel } from '../../../engine/level';
import { addObject, createGeometry, createMaterial, GLOW_OPTIONS } from '../../../engine/materials';
import { SCALE_GLSL, type DisplayScale } from '../display-scale';
import fragmentShader from '../shaders/circle.frag.glsl?raw';
import vertexShader from '../shaders/circle.vert.glsl?raw';

const RING_RADII_AU = [1, 2, 5, 10, 20, 30];
const SEGMENTS = 256;

// circle around the Sun in the ecliptic, its radius is given in AU
export function createCircle(
  scene: Scene,
  scaleUniforms: DisplayScale['uniforms'],
  radiusAu: number,
  opacity: number,
  color: number,
): { line: Line; radius: { value: number } } {
  const positions: number[] = [];
  for (let i = 0; i <= SEGMENTS; i++) {
    const angle = (i / (SEGMENTS / 2)) * Math.PI;
    positions.push(Math.cos(angle), 0, Math.sin(angle));
  }
  const radius = { value: radiusAu };
  const material = createMaterial(
    SCALE_GLSL + vertexShader,
    fragmentShader,
    { ...scaleUniforms, r: radius, al: { value: opacity }, col: { value: new Color(color) } },
    GLOW_OPTIONS,
  );
  const line = addObject(scene, new Line(createGeometry({ position: [positions, 3] }), material));
  return { line, radius };
}

export function createDistanceRings(
  scene: Scene,
  scale: DisplayScale,
): { labels: LevelLabel[]; update(origin: Vector3): void } {
  const rings = RING_RADII_AU.map((radiusAu) => {
    const { line } = createCircle(scene, scale.uniforms, radiusAu, 0.13, 0xffffff);
    const label: LevelLabel = {
      text: `${radiusAu} AE`,
      width: 44,
      targetId: null,
      className: 'scale-mark',
      position: new Vector3(),
      radius: 0,
      isVisible: false,
    };
    return { radiusAu, line, label };
  });

  return {
    labels: rings.map((ring) => ring.label),
    // rings and their labels fade in with the 2D view
    update(origin) {
      for (const { radiusAu, line, label } of rings) {
        line.visible = scale.flatness > 0.3;
        label.isVisible = scale.flatness > 0.6;
        const diagonal = radiusAu * 0.7071;
        label.position.copy(scale.place(new Vector3(diagonal, 0, diagonal))).sub(origin);
      }
    },
  };
}
