import { Vector3 } from 'three';
import type { LevelFrame, LevelLabel } from '../../../engine/level';
import type { Zone } from '../data/zones';
import type { DisplayScale } from '../display-scale';

// camera distances, in radii of the zone, between which its name is shown
const MIN_VIEW_RADII = 0.8;
const MAX_VIEW_RADII = 8;

export function createZoneLabel(
  { id, name, color, innerAu, outerAu, labelDirection }: Zone,
  scale: DisplayScale,
): { label: LevelLabel; update(frame: LevelFrame, isZoneShown: boolean): void } {
  const positionAu = new Vector3(...labelDirection).normalize().multiplyScalar((innerAu + outerAu) / 2);
  const label: LevelLabel = {
    text: name,
    width: name.length * 7.5 + 16,
    targetId: id,
    color,
    position: new Vector3(),
    radius: 0,
    isVisible: false,
  };
  return {
    label,
    update({ origin, cameraDistance, insideTargetId }, isZoneShown) {
      const viewRadii = cameraDistance / scale.distance(positionAu.length());
      label.isVisible =
        isZoneShown && insideTargetId === null && viewRadii > MIN_VIEW_RADII && viewRadii < MAX_VIEW_RADII;
      label.position.copy(scale.place(positionAu)).sub(origin);
    },
  };
}
