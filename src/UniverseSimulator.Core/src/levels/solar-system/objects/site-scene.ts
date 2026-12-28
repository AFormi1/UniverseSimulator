import { Matrix4, Quaternion, Vector3, type Scene } from 'three';
import type { LevelFrame, LevelLabel } from '../../../engine/level';
import { DEG_TO_RAD } from '../../../engine/math';
import type { Site } from '../data/sites';
import type { Companion } from './companion';
import { createSiteModel, SITE_SHARE } from './site-model';

// size of a model, as a share of the camera distance, from which it is more than a dot
const MIN_MODEL_SIZE = 0.03;

export interface SiteView {
  // of the world it stands on, relative to the camera target
  readonly worldPosition: Vector3;
  readonly worldRadius: number;
  readonly sunDirection: Vector3;
  // 0 at true size, where nothing could be seen of it
  readonly enlargement: number;
  readonly isShown: boolean;
}

export interface SiteScene extends Companion {
  readonly site: Site;
  // the world with its position in the scene and its rotation
  updatePosition(worldPosition: Vector3, worldRotation: Quaternion): void;
  update(frame: LevelFrame, view: SiteView): void;
}

// x points to the east, y up and z to the south, in the frame of the world: x to its prime meridian, y to its north pole
function localRotation({ latitudeDeg, longitudeDeg }: Site): Quaternion {
  const latitude = latitudeDeg * DEG_TO_RAD;
  const longitude = longitudeDeg * DEG_TO_RAD;
  const up = new Vector3(
    Math.cos(latitude) * Math.cos(longitude),
    Math.sin(latitude),
    -Math.cos(latitude) * Math.sin(longitude),
  );
  const east = new Vector3(-Math.sin(longitude), 0, -Math.cos(longitude));
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(east, up, new Vector3().crossVectors(east, up)));
}

// a landing site with what stands there and its name; the radius of its world depends on the current scale
export function createSiteScene(scene: Scene, site: Site, worldRadiusNow: () => number): SiteScene {
  const model = createSiteModel(scene, site.model);
  const local = localRotation(site);
  const position = new Vector3();
  const rotation = new Quaternion();
  const label: LevelLabel = {
    text: site.name,
    width: site.name.length * 7.5 + 16,
    targetId: site.id,
    parentTargetId: site.parentId,
    color: site.color,
    position: new Vector3(),
    radius: 0,
    isVisible: false,
  };

  return {
    site,
    parentId: site.parentId,
    label,
    position,
    rotation,
    pose: { radii: 4.6, polarAngle: 1.2, azimuth: 0.5 },
    radius: () => worldRadiusNow() * SITE_SHARE,
    updatePosition(worldPosition, worldRotation) {
      rotation.copy(worldRotation).multiply(local);
      position.set(0, worldRadiusNow(), 0).applyQuaternion(rotation).add(worldPosition);
    },
    update(frame, { worldPosition, worldRadius, sunDirection, enlargement, isShown }) {
      const up = new Vector3(0, 1, 0).applyQuaternion(rotation);
      label.position.copy(worldPosition).addScaledVector(up, worldRadius);
      const cameraOffset = frame.camera.position.clone().sub(worldPosition);
      // the other side of the world is out of sight
      label.isVisible = isShown && cameraOffset.dot(up) > worldRadius;
      const shownRadius = worldRadius * SITE_SHARE * enlargement;
      const isModelLarge = shownRadius > label.position.distanceTo(frame.camera.position) * MIN_MODEL_SIZE;
      label.radius = isModelLarge ? shownRadius : 0;
      const isDrawn = isShown && enlargement > 0.01;
      model.update(isDrawn ? { position: label.position, radius: shownRadius, rotation, sunDirection } : null);
    },
  };
}
