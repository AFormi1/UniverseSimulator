import { Color, Mesh, PlaneGeometry, type Object3D, type Vector3 } from 'three';
import { createMaterial, GLOW_OPTIONS } from '../../../engine/materials';
import noise from '../../../engine/shaders/noise.glsl?raw';
import { LANDMARK_LOOKS } from '../data/landmarks';
import fragmentShader from '../shaders/landmark.frag.glsl?raw';
import vertexShader from '../shaders/landmark.vert.glsl?raw';

interface LandmarkStyle {
  // in scene units
  readonly radius: number;
  readonly look: keyof typeof LANDMARK_LOOKS;
  readonly color: string;
}

export interface LandmarkMesh {
  setPosition(position: Vector3): void;
  setVisibility(visibility: number): void;
}

const quad = new PlaneGeometry(2, 2);

// a picture that always faces the camera
export function createLandmarkMesh(
  parent: Object3D,
  { radius, look, color }: LandmarkStyle,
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
