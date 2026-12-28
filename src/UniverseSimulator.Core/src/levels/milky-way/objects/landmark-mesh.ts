import { Color, Mesh, PlaneGeometry, type Object3D, type Vector3 } from 'three';
import { createMaterial, GLOW_OPTIONS } from '../../../engine/materials';
import { DEG_TO_RAD } from '../../../engine/math';
import noise from '../../../engine/shaders/noise.glsl?raw';
import { LANDMARK_LOOKS, PULSAR_SURROUNDINGS, type PulsarStyle } from '../data/landmarks';
import fragmentShader from '../shaders/landmark.frag.glsl?raw';
import vertexShader from '../shaders/landmark.vert.glsl?raw';

interface LandmarkStyle {
  // in scene units
  readonly radius: number;
  readonly look: keyof typeof LANDMARK_LOOKS;
  readonly color: string;
  readonly pulsar?: PulsarStyle;
}

export interface LandmarkMesh {
  setPosition(position: Vector3): void;
  setVisibility(visibility: number): void;
}

const quad = new PlaneGeometry(2, 2);

// a picture that always faces the camera
export function createLandmarkMesh(
  parent: Object3D,
  { radius, look, color, pulsar }: LandmarkStyle,
  position: Vector3,
  seed: number,
): LandmarkMesh {
  const visibility = { value: 0 };
  const uniforms = {
    radius: { value: radius },
    look: { value: LANDMARK_LOOKS[look] },
    // the renderer writes colours as they are
    color: { value: new Color().setStyle(color, 'srgb-linear') },
    seed: { value: seed * 7.3 },
    visibility,
    beamTilt: { value: (pulsar?.tiltDeg ?? 0) * DEG_TO_RAD },
    beamSpeed: { value: (pulsar?.turnsPerSecond ?? 0) * 2 * Math.PI },
    beamWidth: { value: pulsar?.beamWidth ?? 0 },
    surroundings: { value: PULSAR_SURROUNDINGS[pulsar?.surroundings ?? 'none'] },
  };
  const mesh = new Mesh(quad, createMaterial(vertexShader, noise + fragmentShader, uniforms, GLOW_OPTIONS));
  mesh.position.copy(position);
  mesh.frustumCulled = false;
  parent.add(mesh);
  return {
    setPosition: (newPosition) => void mesh.position.copy(newPosition),
    setVisibility(value) {
      visibility.value = value;
      mesh.visible = value > 0;
    },
  };
}
