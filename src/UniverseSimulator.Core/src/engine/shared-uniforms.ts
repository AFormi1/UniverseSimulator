import { Vector3 } from 'three';

// the property names are the uniform names in the shaders
export const sharedUniforms = {
  // in seconds
  time: { value: 0 },
  // the same, but it stands still while the simulated time does and runs backwards with it
  playTime: { value: 0 },
  px: { value: 1 },
  org: { value: new Vector3() },
};
