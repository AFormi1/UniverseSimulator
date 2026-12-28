import { BackSide, Mesh, Quaternion, SphereGeometry, Vector3, type Scene } from 'three';
import type { LevelLabel } from '../../../engine/level';
import { addObject, createMaterial } from '../../../engine/materials';
import { EARTH_ID } from '../data/bodies';
import groundShader from '../shaders/ground.frag.glsl?raw';
import vertexShader from '../shaders/horizon.vert.glsl?raw';
import skyShader from '../shaders/sky.frag.glsl?raw';
import { createSkyLabel } from './sky-label';

// directions with x to the east, y up and z to the south
const COMPASS: readonly [name: string, x: number, z: number][] = [
  ['N', 0, -1],
  ['NO', 1, -1],
  ['O', 1, 0],
  ['SO', 1, 1],
  ['S', 0, 1],
  ['SW', -1, 1],
  ['W', -1, 0],
  ['NW', -1, -1],
];
const COMPASS_HEIGHT = 0.035;

type Rgb = readonly [number, number, number];

interface Landscape {
  readonly groundNight: Rgb;
  readonly groundDay: Rgb;
  readonly airTop: Rgb;
  readonly airLow: Rgb;
  readonly airDusk: Rgb;
  readonly airNight: Rgb;
}

const BLACK: Rgb = [0, 0, 0];

const LANDSCAPES: Readonly<Record<string, Landscape>> = {
  [EARTH_ID]: {
    groundNight: [0.012, 0.015, 0.018], groundDay: [0.07, 0.09, 0.06],
    airTop: [0.05, 0.13, 0.3], airLow: [0.2, 0.33, 0.5], airDusk: [0.7, 0.3, 0.12], airNight: [0.008, 0.012, 0.025],
  },
  // without air the sky is black by day
  Moon: {
    groundNight: [0.02, 0.02, 0.022], groundDay: [0.3, 0.29, 0.28],
    airTop: BLACK, airLow: BLACK, airDusk: BLACK, airNight: BLACK,
  },
  // dust makes the day yellowish and the sunset blue
  Mars: {
    groundNight: [0.022, 0.013, 0.01], groundDay: [0.27, 0.14, 0.08],
    airTop: [0.16, 0.1, 0.06], airLow: [0.36, 0.23, 0.14], airDusk: [0.14, 0.24, 0.4], airNight: [0.012, 0.008, 0.006],
  },
};

export interface Horizon {
  readonly labels: readonly LevelLabel[];
  // frame turns directions at the place on the given world into scene directions, null hides everything
  update(frame: Quaternion | null, sunDirection: Vector3, worldId: string): void;
}

// ground, daylight and compass around a camera at the origin of the scene
export function createHorizon(scene: Scene): Horizon {
  const uniforms = {
    ls: { value: new Vector3(0, -1, 0) },
    groundNight: { value: new Vector3() },
    groundDay: { value: new Vector3() },
    airTop: { value: new Vector3() },
    airLow: { value: new Vector3() },
    airDusk: { value: new Vector3() },
    airNight: { value: new Vector3() },
  };
  const sphere = new SphereGeometry(1, 96, 64);
  const createDome = (fragmentShader: string, renderOrder: number): Mesh => {
    const material = createMaterial(vertexShader, fragmentShader, uniforms, {
      side: BackSide,
      depthTest: false,
      depthWrite: false,
      transparent: renderOrder > 0,
    });
    const dome = addObject(scene, new Mesh(sphere, material));
    dome.renderOrder = renderOrder;
    dome.visible = false;
    return dome;
  };
  // daylight is painted behind the stars, the ground over everything
  const domes = [createDome(skyShader, -2), createDome(groundShader, 10)];
  const marks = COMPASS.map(([text, x, z]) => ({
    direction: new Vector3(x, 0, z).normalize().setY(COMPASS_HEIGHT),
    label: createSkyLabel(text, 'compass', new Vector3()),
  }));

  return {
    labels: marks.map(({ label }) => label),
    update(frame, sunDirection, worldId) {
      for (const [name, color] of Object.entries(LANDSCAPES[worldId] ?? LANDSCAPES[EARTH_ID])) {
        uniforms[name as keyof Landscape].value.fromArray(color);
      }
      for (const dome of domes) {
        dome.visible = frame !== null;
        if (frame) dome.quaternion.copy(frame);
      }
      for (const { direction, label } of marks) {
        label.isVisible = frame !== null;
        if (frame) label.position.copy(direction).applyQuaternion(frame);
      }
      if (frame) uniforms.ls.value.copy(sunDirection).applyQuaternion(frame.clone().invert());
    },
  };
}
