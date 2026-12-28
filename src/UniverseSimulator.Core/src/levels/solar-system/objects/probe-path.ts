import { Color, Line, LinearSRGBColorSpace, type Scene } from 'three';
import { addObject, createGeometry, createMaterial, GLOW_OPTIONS } from '../../../engine/materials';
import { DAY_MS } from '../../../engine/math';
import { SCALE_GLSL, type DisplayScale } from '../display-scale';
import fragmentShader from '../shaders/probe-path.frag.glsl?raw';
import vertexShader from '../shaders/orbit.vert.glsl?raw';
import { positionAt, type TrajectoryPoint } from '../trajectory';

const SEGMENTS_PER_POINT = 12;

export interface ProbePath {
  // null hides the path
  update(timeMs: number | null): void;
}

// the whole way of a probe, bright where it has already been
export function createProbePath(
  scene: Scene,
  scaleUniforms: DisplayScale['uniforms'],
  path: readonly TrajectoryPoint[],
  color: string,
): ProbePath {
  const startSeconds = path[0][0];
  const daysSinceStart = (seconds: number): number => ((seconds - startSeconds) * 1e3) / DAY_MS;
  const positions: number[] = [];
  const days: number[] = [];
  const addPoint = (seconds: number): void => {
    positions.push(...positionAt(path, seconds * 1e3));
    days.push(daysSinceStart(seconds));
  };
  path.slice(1).forEach(([toSeconds], index) => {
    const fromSeconds = path[index][0];
    for (let i = 0; i < SEGMENTS_PER_POINT; i++) {
      addPoint(fromSeconds + ((toSeconds - fromSeconds) * i) / SEGMENTS_PER_POINT);
    }
  });
  addPoint(path[path.length - 1][0]);

  const day = { value: 0 };
  const col = { value: new Color().setStyle(color, LinearSRGBColorSpace) };
  const geometry = createGeometry({ position: [positions, 3], f: [days, 1] });
  const material = createMaterial(
    SCALE_GLSL + vertexShader,
    fragmentShader,
    { ...scaleUniforms, day, col },
    GLOW_OPTIONS,
  );
  const line = addObject(scene, new Line(geometry, material));
  line.visible = false;

  return {
    update(timeMs) {
      line.visible = timeMs !== null;
      if (timeMs !== null) day.value = daysSinceStart(timeMs / 1e3);
    },
  };
}
