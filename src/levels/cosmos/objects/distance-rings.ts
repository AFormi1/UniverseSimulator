import { Line, Vector3, type Object3D } from 'three';
import type { LevelLabel } from '../../../engine/level';
import { createGeometry } from '../../../engine/materials';
import { lightYears } from '../../milky-way/coordinates';
import { createLineMaterial } from '../../shared/line-material';

const RING_LIGHT_YEARS = [1e6, 2e6, 3e6, 20e6, 40e6, 60e6, 200e6, 400e6, 600e6, 1e9, 2e9, 3e9, 10e9, 20e9, 30e9];
// sizes at which a ring is useful, as a share of the camera distance
const MIN_SHARE = 0.08;
const MAX_SHARE = 2;
const SEGMENTS = 256;
const COLOR = '#2c3f66';
const LABEL_DIRECTION = new Vector3(-0.565, 0, -0.825).normalize();

export interface DistanceRings {
  readonly labels: readonly LevelLabel[];
  // center is the middle of the Milky Way, relative to the camera target
  update(center: Vector3, cameraDistance: number): void;
}

// circles around the Milky Way in its plane, they give an idea of the size of empty space
export function createDistanceRings(parent: Object3D): DistanceRings {
  const positions = Array.from({ length: SEGMENTS + 1 }, (_, i) => {
    const angle = (i / SEGMENTS) * 2 * Math.PI;
    return [Math.cos(angle), 0, Math.sin(angle)];
  }).flat();
  const geometry = createGeometry({ position: [positions, 3] });
  const material = createLineMaterial(COLOR);
  const rings = RING_LIGHT_YEARS.map((ringLightYears) => {
    const radius = lightYears(ringLightYears);
    const line = new Line(geometry, material);
    line.scale.setScalar(radius);
    line.frustumCulled = false;
    parent.add(line);
    const text = ringLightYears < 1e9 ? `${ringLightYears / 1e6} Mio. Lichtjahre` : `${ringLightYears / 1e9} Mrd. Lichtjahre`;
    const label: LevelLabel = {
      text,
      width: text.length * 6.5 + 14,
      targetId: null,
      className: 'scale-mark',
      position: new Vector3(),
      radius: 0,
      isVisible: false,
    };
    return { radius, line, label };
  });

  return {
    labels: rings.map(({ label }) => label),
    update(center, cameraDistance) {
      for (const { radius, line, label } of rings) {
        line.position.copy(center);
        const share = radius / cameraDistance;
        line.visible = label.isVisible = share > MIN_SHARE && share < MAX_SHARE;
        label.position.copy(center).addScaledVector(LABEL_DIRECTION, radius);
      }
    },
  };
}
