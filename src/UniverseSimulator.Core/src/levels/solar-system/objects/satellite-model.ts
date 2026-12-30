import { BoxGeometry, CylinderGeometry, Euler, Group, Quaternion, Vector3, type Scene } from 'three';
import type { Satellite } from '../data/satellites';
import vertexShader from '../shaders/surface.vert.glsl?raw';
import { createCraftParts, type CraftParts } from '../../../engine/craft-parts';

export interface SatellitePose {
  // relative to the camera target
  readonly position: Vector3;
  readonly unitsPerMetre: number;
  // see SatelliteScene
  readonly rotation: Quaternion;
  readonly sunDirection: Vector3;
}

export interface SatelliteModel {
  // null hides the satellite
  update(pose: SatellitePose | null): void;
}

// a telescope keeps pointing to the same stars
const TELESCOPE_ATTITUDE = new Quaternion().setFromEuler(new Euler(0.5, 0.7, 0.2));

// Simplified from the real ones. x points to the right, y away from the Earth and -z along the flight. The solar panels
// turn around the x axis.
function buildStation({ createSurface, addPart, addRod }: CraftParts, panels: Group): void {
  const white = createSurface('#e8e6e0', 0.3);
  const grey = createSurface('#9c9a96', 0.5);
  const gold = createSurface('#b5813a', 0.35);
  const dark = createSurface('#3b4260', 0.3);

  // the long truss with four pairs of wings
  addPart(new BoxGeometry(100, 3.5, 3.5), grey);
  for (const x of [-48, -34, 34, 48]) {
    addRod(new Vector3(x, 0, -36), new Vector3(x, 0, 36), 0.4, grey, panels);
    for (const side of [-1, 1]) {
      for (const half of [-1, 1]) {
        addPart(new BoxGeometry(4.8, 0.15, 32).translate(x + half * 2.9, 0, side * 20), gold, panels);
      }
    }
  }
  // radiators
  for (const side of [-1, 1]) addPart(new BoxGeometry(9, 0.2, 21).translate(side * 14, 1, 13), white);

  // the modules below it, from the front to the Russian ones at the back
  const addModule = (from: Vector3, to: Vector3, radius: number): void => addRod(from, to, radius, white);
  addModule(new Vector3(0, -5, -18), new Vector3(0, -5, -11), 2.2);
  addModule(new Vector3(0, -5, -10), new Vector3(0, -5, -2), 2.2);
  addModule(new Vector3(0, -5, -1), new Vector3(0, -5, 5), 2.2);
  addModule(new Vector3(0, -5, 6), new Vector3(0, -5, 19), 2);
  addModule(new Vector3(0, -5, 20), new Vector3(0, -5, 33), 1.9);
  addRod(new Vector3(0, -5, -20), new Vector3(0, -5, 35), 1.2, grey);
  // Columbus on the right, Kibo on the left
  addModule(new Vector3(2, -5, -15), new Vector3(9, -5, -15), 2.2);
  addModule(new Vector3(-2, -5, -15), new Vector3(-13, -5, -15), 2.2);
  addPart(new BoxGeometry(5, 0.6, 5).translate(-16, -6, -15), grey);
  addPart(new BoxGeometry(28, 0.2, 3).translate(0, -5, 29), dark);
  // spaceships that have docked
  addPart(new CylinderGeometry(1, 2, 4, 20).rotateX(-Math.PI / 2).translate(0, -5, -22), white);
  addPart(new CylinderGeometry(1.3, 0.8, 6, 20).translate(0, -10, 14), grey);
}

function buildTelescope({ createSurface, addPart, addRod }: CraftParts, panels: Group): void {
  const silver = createSurface('#c3c7cd', 0.4);
  const dark = createSurface('#2c2e36', 0.4);
  const blue = createSurface('#33498c', 0.35);
  const gold = createSurface('#d9ab4e', 0.4);

  addPart(new CylinderGeometry(1.53, 1.53, 8.6, 40, 1, true).rotateX(Math.PI / 2).translate(0, 0, -2.3), silver);
  addPart(new CylinderGeometry(1.45, 1.45, 0.1, 40).rotateX(Math.PI / 2).translate(0, 0, -5), dark);
  addPart(new CylinderGeometry(2.15, 2.15, 4.2, 40).rotateX(Math.PI / 2).translate(0, 0, 4.1), silver);
  for (const z of [-6.5, -2.3, 1.9, 6.2]) {
    const radius = z > 2 ? 2.2 : 1.6;
    addPart(new CylinderGeometry(radius, radius, 0.12, 40, 1, true).rotateX(Math.PI / 2).translate(0, 0, z), gold);
  }
  // the open lid
  addPart(new CylinderGeometry(1.5, 1.5, 0.1, 40).rotateX(0.5).translate(0, 2.8, -7.2), silver);
  for (const side of [-1, 1]) {
    addRod(new Vector3(side * 1.4, 0, 0), new Vector3(side * 5.4, 0, 0), 0.08, gold, panels);
    addPart(new BoxGeometry(2.44, 0.06, 7.54).translate(side * 4.2, 0, 0), blue, panels);
    // the two aerials
    addRod(new Vector3(0, side * 1.5, 1), new Vector3(0, side * 4, 1), 0.06, gold);
    addPart(new CylinderGeometry(0.65, 0.65, 0.12, 24).translate(0, side * 4, 1), silver);
  }
}

export function createSatelliteModel(scene: Scene, kind: Satellite['model']): SatelliteModel {
  const craft = createCraftParts(scene, vertexShader);
  const { model, sunDirection } = craft;
  const panels = new Group();
  model.add(panels);
  if (kind === 'station') buildStation(craft, panels);
  else buildTelescope(craft, panels);

  return {
    update(pose) {
      model.visible = pose !== null;
      if (!pose) return;
      model.position.copy(pose.position);
      model.scale.setScalar(pose.unitsPerMetre);
      model.quaternion.copy(kind === 'telescope' ? TELESCOPE_ATTITUDE : pose.rotation);
      sunDirection.copy(pose.sunDirection);
      const localSun = sunDirection.clone().applyQuaternion(model.quaternion.clone().invert());
      panels.rotation.x = Math.atan2(localSun.z, localSun.y);
    },
  };
}
