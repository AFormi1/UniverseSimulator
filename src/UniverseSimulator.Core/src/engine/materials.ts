import {
  AdditiveBlending,
  BufferGeometry,
  Float32BufferAttribute,
  ShaderMaterial,
  type IUniform,
  type Object3D,
  type Scene,
  type ShaderMaterialParameters,
} from 'three';
import { PROJECTION_GLSL } from './projection';
import { sharedUniforms } from './shared-uniforms';

export const GLOW_OPTIONS: ShaderMaterialParameters = {
  transparent: true,
  depthWrite: false,
  blending: AdditiveBlending,
};

export const createMaterial = (
  vertexShader: string,
  fragmentShader: string,
  uniforms: Record<string, IUniform> = {},
  options: ShaderMaterialParameters = {},
): ShaderMaterial =>
  new ShaderMaterial({
    vertexShader: PROJECTION_GLSL + vertexShader,
    fragmentShader,
    uniforms: { ...sharedUniforms, ...uniforms },
    ...options,
  });

export function addObject<O extends Object3D>(scene: Scene, object: O): O {
  // positions are computed in the shaders or relative to the camera target
  object.frustumCulled = false;
  scene.add(object);
  return object;
}

export function createGeometry(attributes: Record<string, [values: number[], itemSize: number]>): BufferGeometry {
  const geometry = new BufferGeometry();
  for (const [name, [values, itemSize]] of Object.entries(attributes)) {
    geometry.setAttribute(name, new Float32BufferAttribute(values, itemSize));
  }
  return geometry;
}
