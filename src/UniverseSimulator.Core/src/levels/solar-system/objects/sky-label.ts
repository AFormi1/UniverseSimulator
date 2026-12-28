import type { Vector3 } from 'three';
import type { LevelLabel } from '../../../engine/level';

// a name at the sky that can not be selected
export const createSkyLabel = (text: string, className: string, position: Vector3): LevelLabel => ({
  text,
  width: text.length * 7 + 14,
  targetId: null,
  className,
  position,
  radius: 0,
  isVisible: false,
});
