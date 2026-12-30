import {
  BoxGeometry,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  SphereGeometry,
  Vector3,
  type BufferGeometry,
  type Quaternion,
  type Scene,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { SiteModel } from '../data/sites';
import vertexShader from '../shaders/surface.vert.glsl?raw';
import { createCraftParts, type CraftParts } from '../../../engine/craft-parts';

// size of a model as a share of the radius of the world it stands on, far too large to be seen at all
export const SITE_SHARE = 0.03;

// half of the extent in metres
const EXTENTS: Record<SiteModel, number> = {
  apollo: 9,
  'apollo-with-car': 9,
  capsule: 1.2,
  lunokhod: 2.4,
  lander: 3.4,
  rover: 3,
};
// brightness of the lamp that replaces the Sun at night
const NIGHT_LIGHT = 0.65;
// larger than real ones, which could hardly be seen
const FOOTPRINT_LENGTH = 0.55;
const STEP_LENGTH = 0.85;

interface Builder extends CraftParts {
  // height of the ground in metres, the enlarged models stand on a world that is noticeably round
  ground(x: number, z: number): number;
}

type Point = readonly [x: number, z: number];

const flatOnGround = (geometry: BufferGeometry, x: number, z: number, heading: number, y: number): BufferGeometry =>
  geometry.rotateX(-Math.PI / 2).rotateY(heading).translate(x, y, z);

// calls back at even distances along a way
function walk(way: readonly Point[], step: number, visit: (x: number, z: number, heading: number, index: number) => void): void {
  let index = 0;
  for (let i = 1; i < way.length; i++) {
    const [fromX, fromZ] = way[i - 1];
    const dx = way[i][0] - fromX;
    const dz = way[i][1] - fromZ;
    const length = Math.hypot(dx, dz);
    for (let done = 0; done < length; done += step) {
      visit(fromX + (dx * done) / length, fromZ + (dz * done) / length, Math.atan2(-dx, -dz), index++);
    }
  }
}

// the marks of boots: a sole and a heel, left and right in turn
function addFootprints({ createSurface, addPart, ground }: Builder, ways: readonly (readonly Point[])[]): void {
  const marks: BufferGeometry[] = [];
  for (const way of ways) {
    walk(way, STEP_LENGTH, (x, z, heading, index) => {
      const side = index % 2 ? 0.2 : -0.2;
      const footX = x + side * Math.cos(heading);
      const footZ = z - side * Math.sin(heading);
      const y = ground(footX, footZ) + 0.05;
      const sole = new CircleGeometry(FOOTPRINT_LENGTH * 0.3, 14).scale(0.72, 1.15, 1).translate(0, FOOTPRINT_LENGTH * 0.2, 0);
      const heel = new CircleGeometry(FOOTPRINT_LENGTH * 0.2, 12).translate(0, -FOOTPRINT_LENGTH * 0.33, 0);
      for (const mark of [sole, heel]) marks.push(flatOnGround(mark, footX, footZ, heading, y));
    });
  }
  addPart(mergeGeometries(marks), createSurface('#2a2826', 0));
}

function addTracks({ createSurface, addPart, ground }: Builder, way: readonly Point[], gauge: number, color: string): void {
  const marks: BufferGeometry[] = [];
  walk(way, 0.3, (x, z, heading) => {
    for (const side of [-gauge / 2, gauge / 2]) {
      const trackX = x + side * Math.cos(heading);
      const trackZ = z - side * Math.sin(heading);
      const mark = new CircleGeometry(0.13, 4).rotateZ(Math.PI / 4).scale(1.2, 1.1, 1);
      marks.push(flatOnGround(mark, trackX, trackZ, heading, ground(trackX, trackZ) + 0.03));
    }
  });
  addPart(mergeGeometries(marks), createSurface(color, 0));
}

function addWheels({ createSurface, addPart }: Builder, x: number, zs: readonly number[], radius: number, atX = 0, atZ = 0): void {
  const dark = createSurface('#38383c', 0.2);
  for (const side of [-x, x]) {
    for (const z of zs) {
      addPart(
        new CylinderGeometry(radius, radius, radius * 0.9, 20).rotateZ(Math.PI / 2).translate(atX + side, radius, atZ + z),
        dark,
      );
    }
  }
}

function addFlag({ createSurface, addPart, addRod, ground }: Builder, x: number, z: number): void {
  const metal = createSurface('#cfd2d6', 0.4);
  const red = createSurface('#c23a3a', 0);
  const white = createSurface('#f2f0ea', 0);
  const blue = createSurface('#33498c', 0);
  const foot = ground(x, z);
  const top = foot + 3.2;
  addRod(new Vector3(x, foot, z), new Vector3(x, top, z), 0.04, metal);
  addRod(new Vector3(x, top, z), new Vector3(x + 2.1, top, z), 0.03, metal);
  const stripes = 7;
  const height = 1.26 / stripes;
  for (let i = 0; i < stripes; i++) {
    addPart(new BoxGeometry(2.05, height, 0.03).translate(x + 1.05, top - (i + 0.5) * height, z), i % 2 ? white : red);
  }
  addPart(new BoxGeometry(0.85, height * 4, 0.05).translate(x + 0.45, top - height * 2, z), blue);
}

function buildApollo(builder: Builder, hasCar: boolean): void {
  const { createSurface, addPart, addRod, ground } = builder;
  const gold = createSurface('#c99a45', 0.5);
  const grey = createSurface('#a9a8a4', 0.3);
  const white = createSurface('#e4e2dc', 0.2);
  const dark = createSurface('#3a3a40', 0.3);

  // the lower part of the lander, all that has been left of it
  addPart(new CylinderGeometry(2.1, 2.1, 1.6, 8).rotateY(Math.PI / 8).translate(0, 2.1, 0), gold);
  addPart(new CylinderGeometry(1.9, 1.9, 0.15, 8).rotateY(Math.PI / 8).translate(0, 2.95, 0), dark);
  addPart(new CylinderGeometry(0.4, 0.75, 0.9, 20).translate(0, 0.95, 0), dark);
  for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const foot = new Vector3(x * 4.2, ground(x * 4.2, z * 4.2) + 0.1, z * 4.2);
    addRod(new Vector3(x * 2, 2.7, z * 2), foot, 0.1, gold);
    addRod(new Vector3(x * 1.9 + z * 0.8, 1.5, z * 1.9 + x * 0.8), foot, 0.05, grey);
    addRod(new Vector3(x * 1.9 - z * 0.8, 1.5, z * 1.9 - x * 0.8), foot, 0.05, grey);
    addPart(new CylinderGeometry(0.45, 0.35, 0.15, 20).translate(...foot.toArray()), gold);
  }
  // the ladder
  for (const x of [-0.25, 0.25]) addRod(new Vector3(x, 2.8, 2.15), new Vector3(x, 0.7, 3.8), 0.03, white);
  for (let i = 0; i < 6; i++) {
    const share = i / 5;
    addPart(new BoxGeometry(0.5, 0.04, 0.04).translate(0, 2.7 - share * 1.9, 2.23 + share * 1.5), white);
  }
  addFlag(builder, 5, 4);
  // an experiment
  const boxX = -6;
  const boxZ = -3;
  addPart(new BoxGeometry(0.8, 0.4, 0.6).translate(boxX, ground(boxX, boxZ) + 0.25, boxZ), white);
  addPart(new BoxGeometry(1, 0.05, 1).rotateX(0.6).translate(boxX + 1.3, ground(boxX, boxZ) + 0.4, boxZ), grey);

  addFootprints(builder, [
    [[0, 4.8], [1.8, 5.6], [4.6, 4.8]],
    [[4.8, 3.2], [5.4, 0.5], [4.4, -3.6], [1, -5.8], [-3, -5.2], [-5.2, -3.6]],
    [[-5.6, -1.8], [-5.4, 1.8], [-3, 4.6], [-0.4, 5]],
    [[0.6, 5.4], [0.2, 7.6]],
  ]);

  if (!hasCar) return;
  const carX = -6;
  const carZ = 5;
  const floor = ground(carX, carZ);
  addWheels(builder, 0.95, [-1.15, 1.15], 0.41, carX, carZ);
  addPart(new BoxGeometry(1.5, 0.12, 3).translate(carX, floor + 0.6, carZ), grey);
  for (const side of [-0.4, 0.4]) {
    addPart(new BoxGeometry(0.55, 0.08, 0.5).translate(carX + side, floor + 0.95, carZ + 0.1), white);
    addPart(new BoxGeometry(0.55, 0.6, 0.06).translate(carX + side, floor + 1.2, carZ + 0.38), white);
  }
  // the aerial like an umbrella
  addRod(new Vector3(carX, floor + 0.6, carZ - 1.3), new Vector3(carX, floor + 2.1, carZ - 1.3), 0.04, grey);
  addPart(new ConeGeometry(0.6, 0.25, 24, 1, true).rotateX(Math.PI).translate(carX, floor + 2.2, carZ - 1.3), gold);
  addTracks(builder, [[carX, carZ + 1.6], [carX + 1, carZ + 3.4], [carX + 4, carZ + 4.4]], 1.9, '#2a2826');
}

// opened like a flower
function buildCapsule({ createSurface, addPart, addRod }: Builder): void {
  const metal = createSurface('#b9bbbf', 0.4);
  const dark = createSurface('#3a3a40', 0.3);
  addPart(new SphereGeometry(0.29, 28, 20).translate(0, 0.33, 0), metal);
  addPart(new CylinderGeometry(0.08, 0.08, 0.2, 16).translate(0, 0.68, 0), dark);
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * 2 * Math.PI;
    addPart(new CircleGeometry(0.27, 20).rotateX(-1.4).translate(0, 0.1, 0.5).rotateY(angle), metal);
    const foot = new Vector3(0.15, 0.55, 0.15).applyAxisAngle(new Vector3(0, 1, 0), angle);
    addRod(foot, foot.clone().multiplyScalar(2.2).setY(1.2), 0.01, dark);
  }
}

function buildLunokhod(builder: Builder): void {
  const { createSurface, addPart, addRod } = builder;
  const silver = createSurface('#bfc3c8', 0.4);
  const blue = createSurface('#33498c', 0.3);
  const dark = createSurface('#38383c', 0.3);
  addWheels(builder, 0.8, [-0.85, -0.28, 0.28, 0.85], 0.255);
  addPart(new CylinderGeometry(1.07, 0.75, 0.65, 32).translate(0, 0.95, 0), silver);
  // the lid with solar cells, folded back
  addPart(new CylinderGeometry(1.07, 1.07, 0.08, 32).rotateX(0.9).translate(0, 1.95, 1.25), blue);
  for (const side of [-0.25, 0.25]) {
    addPart(new CylinderGeometry(0.1, 0.1, 0.25, 16).rotateX(Math.PI / 2).translate(side, 1, -1), dark);
  }
  addRod(new Vector3(0.5, 1.2, -0.7), new Vector3(0.5, 2, -0.9), 0.03, silver);
  addPart(new ConeGeometry(0.12, 0.4, 16).translate(0.5, 2.1, -0.9), silver);
  addTracks(builder, [[0, 1], [0.3, 1.8], [1, 2.6]], 1.6, '#2a2826');
}

function buildLander({ createSurface, addPart, addRod, ground }: Builder): void {
  const gold = createSurface('#c99a45', 0.4);
  const white = createSurface('#dcdad4', 0.2);
  const blue = createSurface('#33498c', 0.3);
  const grey = createSurface('#96969a', 0.3);
  addPart(new CylinderGeometry(1, 1, 0.5, 6).translate(0, 1, 0), gold);
  addPart(new CylinderGeometry(0.9, 0.9, 0.05, 6).translate(0, 1.28, 0), white);
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * 2 * Math.PI + Math.PI / 6;
    const x = Math.cos(angle);
    const z = Math.sin(angle);
    const foot = new Vector3(x * 1.6, ground(x * 1.6, z * 1.6) + 0.05, z * 1.6);
    addRod(new Vector3(x * 0.85, 1, z * 0.85), foot, 0.05, grey);
    addPart(new CylinderGeometry(0.2, 0.2, 0.08, 16).translate(...foot.toArray()), grey);
  }
  for (const side of [-1, 1]) {
    addRod(new Vector3(side * 0.9, 1.15, 0), new Vector3(side * 1.3, 1.15, 0), 0.04, grey);
    addPart(new CylinderGeometry(0.95, 0.95, 0.04, 10).translate(side * 2.2, 1.15, 0), blue);
  }
  addRod(new Vector3(0.3, 1.3, 0.3), new Vector3(0.3, 2, 0.3), 0.04, grey);
  addPart(new ConeGeometry(0.4, 0.2, 24, 1, true).rotateX(Math.PI - 0.7).translate(0.3, 2.1, 0.3), white);
  // the arm that digs
  addRod(new Vector3(-0.3, 1.2, -0.9), new Vector3(-0.4, 1.5, -1.8), 0.04, grey);
  addRod(new Vector3(-0.4, 1.5, -1.8), new Vector3(-0.4, 0.2, -2.5), 0.04, grey);
}

function buildRover(builder: Builder): void {
  const { createSurface, addPart, addRod } = builder;
  const white = createSurface('#dcdad4', 0.2);
  const grey = createSurface('#96969a', 0.3);
  const dark = createSurface('#38383c', 0.3);
  addWheels(builder, 1.15, [-1.1, 0, 1.1], 0.26);
  addPart(new BoxGeometry(1.3, 0.45, 1.9).translate(0, 0.95, 0), white);
  addPart(new BoxGeometry(1.5, 0.05, 2).translate(0, 1.2, 0), grey);
  for (const side of [-1.05, 1.05]) {
    addRod(new Vector3(side, 0.35, -1.1), new Vector3(side * 0.8, 0.95, -0.3), 0.05, grey);
    addRod(new Vector3(side, 0.35, 1.1), new Vector3(side * 0.8, 0.95, -0.3), 0.05, grey);
  }
  // the mast with the camera
  addRod(new Vector3(0.45, 1.2, -0.8), new Vector3(0.45, 2.1, -0.8), 0.06, white);
  addPart(new BoxGeometry(0.55, 0.25, 0.3).translate(0.45, 2.2, -0.8), white);
  addPart(new CylinderGeometry(0.08, 0.08, 0.05, 16).rotateX(Math.PI / 2).translate(0.45, 2.2, -0.97), dark);
  // the arm in front, power and aerial at the back
  addRod(new Vector3(-0.3, 0.95, -0.95), new Vector3(-0.35, 1.2, -1.7), 0.05, grey);
  addRod(new Vector3(-0.35, 1.2, -1.7), new Vector3(-0.2, 0.55, -2.1), 0.05, grey);
  addPart(new BoxGeometry(0.3, 0.3, 0.25).translate(-0.2, 0.5, -2.15), dark);
  addPart(new CylinderGeometry(0.2, 0.2, 0.6, 16).rotateX(1).translate(0, 1.25, 1.25), dark);
  addPart(new CylinderGeometry(0.25, 0.25, 0.05, 6).rotateX(0.4).translate(-0.4, 1.5, 0.5), grey);
  addTracks(builder, [[0, 1.3], [0.2, 2.2], [0.9, 3.4]], 2.3, '#5a3522');
}

export interface SitePose {
  // relative to the camera target
  readonly position: Vector3;
  readonly radius: number;
  // see SiteScene
  readonly rotation: Quaternion;
  readonly sunDirection: Vector3;
}

// null hides the model
export function createSiteModel(scene: Scene, kind: SiteModel): { update(pose: SitePose | null): void } {
  const parts = createCraftParts(scene, vertexShader);
  const extent = EXTENTS[kind];
  const worldRadius = extent / SITE_SHARE;
  const builder: Builder = { ...parts, ground: (x, z) => -(x * x + z * z) / (2 * worldRadius) };
  if (kind === 'capsule') buildCapsule(builder);
  else if (kind === 'lunokhod') buildLunokhod(builder);
  else if (kind === 'lander') buildLander(builder);
  else if (kind === 'rover') buildRover(builder);
  else buildApollo(builder, kind === 'apollo-with-car');

  const { model, sunDirection } = parts;
  return {
    update(pose) {
      model.visible = pose !== null;
      if (!pose) return;
      model.position.copy(pose.position);
      model.scale.setScalar(pose.radius / extent);
      model.quaternion.copy(pose.rotation);
      const up = new Vector3(0, 1, 0).applyQuaternion(pose.rotation);
      if (pose.sunDirection.dot(up) > 0) sunDirection.copy(pose.sunDirection);
      else sunDirection.copy(up).multiplyScalar(NIGHT_LIGHT);
    },
  };
}
