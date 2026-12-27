import { Color, Mesh, PlaneGeometry, type Object3D, type Vector3 } from 'three';
import { createMaterial, GLOW_OPTIONS } from '../../../engine/materials';
import noise from '../../../engine/shaders/noise.glsl?raw';
import { lightYears } from '../coordinates';
import { LANDMARK_LOOKS, type Landmark } from '../data/landmarks';
import fragmentShader from '../shaders/landmark.frag.glsl?raw';
import vertexShader from '../shaders/landmark.vert.glsl?raw';

export interface LandmarkMesh {
  setVisibility(visibility: number): void;
}

const quad = new PlaneGeometry(2, 2);

// a picture that always faces the camera
export function createLandmarkMesh(parent: Object3D, landmark: Landmark, position: Vector3, seed: number): LandmarkMesh {
  const visibility = { value: 0 };
  const uniforms = {
    radius: { value: lightYears(landmark.radius) },
    look: { value: LANDMARK_LOOKS[landmark.look] },
    // the renderer writes colours as they are
    color: { value: new Color().setStyle(landmark.color, 'srgb-linear') },
    seed: { value: seed * 7.3 },
    visibility,
  };
  const mesh = new Mesh(quad, createMaterial(vertexShader, noise + fragmentShader, uniforms, GLOW_OPTIONS));
  mesh.position.copy(position);
  mesh.frustumCulled = false;
  parent.add(mesh);
  return {
    setVisibility(value) {
      visibility.value = value;
      mesh.visible = value > 0;
    },
  };
}
