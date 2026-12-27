import { Vector3 } from 'three';

// the property names are the uniform names in the shaders
export const sharedUniforms = {
  time: { value: 0 },
  px: { value: 1 },
  org: { value: new Vector3() },
};
