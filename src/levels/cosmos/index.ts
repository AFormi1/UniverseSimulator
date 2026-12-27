import { Group, MathUtils, Scene, Vector3 } from 'three';
import type { Level, LevelFrame, LevelLabel } from '../../engine/level';
import { DEG_TO_RAD, mix } from '../../engine/math';
import { formatNumber } from '../../ui/format';
import { fromCatalog, fromGalactic, lightYears, SUN_POSITION } from '../milky-way/coordinates';
import { SUN_ID } from '../milky-way/data/landmarks';
import { createLandmarkMesh, type LandmarkMesh } from '../milky-way/objects/landmark-mesh';
import { sunOrbits } from '../milky-way/timeline';
import { fetchRows } from '../shared/fetch-rows';
import { LOCAL_GROUP_MOOD } from '../shared/moods';
import dwarfGalaxiesUrl from './data/dwarf-galaxies.json?url';
import { GALAXIES, MILKY_WAY_ID, type Galaxy } from './data/galaxies';
import { LOCAL_GROUP_REGION } from './data/regions';
import { createDistanceRings } from './objects/distance-rings';
import { createDwarfGalaxies, type CatalogDwarfGalaxy } from './objects/dwarf-galaxies';
import { createSpiralGalaxy, type SpiralGalaxy } from './objects/spiral-galaxy';

// distance to its host, as a share of the view height, from which on a small galaxy is named
const MIN_LABEL_SEPARATION = 0.05;
// small enough for the passage into the Milky Way
const MILKY_WAY_VIEW_DISTANCE = 600;
const MIN_RINGS_DISTANCE = 1500;
// camera distances between which a glow takes over from the detailed picture of the Milky Way
const GLOW_HIDDEN_DISTANCE = 3000;
const GLOW_SHOWN_DISTANCE = 12000;
const GLOW_RADIUS = 14;

interface SceneGalaxy {
  readonly galaxy: Galaxy;
  // in the scene today and without flattening
  readonly position: Vector3;
  readonly label: LevelLabel;
  readonly mesh?: LandmarkMesh;
  readonly spiral?: SpiralGalaxy;
}

// Everything beyond the Milky Way, in the same axes and units. The Milky Way itself is drawn by its own level.
export async function createCosmos(milkyWay: Level): Promise<Level> {
  const dwarfGalaxies = await fetchRows<CatalogDwarfGalaxy>(dwarfGalaxiesUrl);
  const scene = new Scene();
  // 1 = flat for the 2D view
  let flatness = 0;
  let discRotation = 0;

  const distanceRings = createDistanceRings(scene);
  const createCatalogGroup = (rows: readonly CatalogDwarfGalaxy[]): Group => {
    const aroundSun = new Group();
    aroundSun.position.copy(SUN_POSITION);
    createDwarfGalaxies(aroundSun, rows);
    return new Group().add(aroundSun);
  };
  const isNearMilkyWay = ([, , , , , , isNear]: CatalogDwarfGalaxy): boolean => isNear === 1;
  // they turn with the Milky Way, like everything in its own level
  const satellites = createCatalogGroup(dwarfGalaxies.filter(isNearMilkyWay));
  const others = createCatalogGroup(dwarfGalaxies.filter((row) => !isNearMilkyWay(row)));
  scene.add(satellites, others);
  const milkyWayGlow = createLandmarkMesh(
    scene,
    { radius: GLOW_RADIUS, look: 'elliptical', color: '#ffe2b0' },
    new Vector3(),
    0,
  );

  const galaxies = new Map(
    GALAXIES.map((galaxy, index): [string, SceneGalaxy] => {
      const radius = lightYears(galaxy.radius);
      const position = fromGalactic(...galaxy.galactic).add(SUN_POSITION);
      const label: LevelLabel = {
        text: galaxy.name,
        width: galaxy.name.length * 7.5 + 16,
        targetId: galaxy.id,
        parentTargetId: galaxy.hostId,
        color: galaxy.color,
        position: new Vector3(),
        radius,
        isVisible: true,
      };
      const { disc, look, color, isDrawnByMilkyWay } = galaxy;
      if (isDrawnByMilkyWay) return [galaxy.id, { galaxy, position, label }];
      if (disc) {
        const spiral = createSpiralGalaxy(scene, { radius: galaxy.radius, color, disc }, index);
        return [galaxy.id, { galaxy, position, label, spiral }];
      }
      const mesh = createLandmarkMesh(scene, { radius, look, color }, position, index);
      return [galaxy.id, { galaxy, position, label, mesh }];
    }),
  );

  const findGalaxy = (id: string): SceneGalaxy => {
    const galaxy = galaxies.get(id);
    if (!galaxy) throw new Error(`Unknown galaxy: ${id}`);
    return galaxy;
  };

  const turnsWithMilkyWay = ({ id, hostId }: Galaxy): boolean => id === MILKY_WAY_ID || hostId === MILKY_WAY_ID;

  // the Milky Way is followed at the place of the Sun, which is where zooming in leads
  function anchorOf(id: string): Vector3 {
    const { galaxy, position } = findGalaxy(id);
    const placed = position.clone();
    if (turnsWithMilkyWay(galaxy)) placed.applyQuaternion(milkyWay.galacticFrame());
    placed.y *= 1 - flatness;
    return placed;
  }

  function isLabelShown({ galaxy, label }: SceneGalaxy, { camera, focusId, insideTargetId }: LevelFrame): boolean {
    if (insideTargetId !== null) return insideTargetId !== galaxy.id && galaxy.hostId !== insideTargetId;
    if (!galaxy.hostId || galaxy.id === focusId) return true;
    const hostPosition = findGalaxy(galaxy.hostId).label.position;
    const viewHeight = 2 * hostPosition.distanceTo(camera.position) * Math.tan((camera.fov / 2) * DEG_TO_RAD);
    return label.position.distanceTo(hostPosition) > viewHeight * MIN_LABEL_SEPARATION;
  }

  return {
    ...milkyWay,
    id: 'cosmos',
    viewLabel: '3D-Ansicht der Lokalen Gruppe',
    scene,
    targets: GALAXIES,
    homeTargetId: MILKY_WAY_ID,
    regions: [LOCAL_GROUP_REGION],
    homeRegionId: LOCAL_GROUP_REGION.id,
    maxDistance: 32000,
    labels: [...[...galaxies.values()].map(({ label }) => label), ...distanceRings.labels],

    updatePositions(timeMs) {
      milkyWay.updatePositions(timeMs);
      // illustrative, as fast as the Milky Way
      discRotation = sunOrbits(timeMs) * 2 * Math.PI;
    },
    anchorOf,
    radiusOf: (id) => lightYears(findGalaxy(id).galaxy.radius),
    closeUpPose(id, { azimuth, isNarrow }) {
      const { galaxy } = findGalaxy(id);
      if (id === MILKY_WAY_ID) return { distance: MILKY_WAY_VIEW_DISTANCE, polarAngle: 1.02, azimuth };
      const distance = lightYears(galaxy.radius) * (isNarrow ? 6 : 4);
      if (!galaxy.disc) return { distance: distance * 1.5, polarAngle: 1.2, azimuth };
      // from above the disc, but not straight, so that its tilt can be seen
      const axis = fromCatalog(galaxy.disc.spinAxis).normalize();
      if (axis.y < 0) axis.negate();
      return {
        distance,
        polarAngle: MathUtils.clamp(Math.acos(axis.y) + 0.3, 0.6, 1.35),
        azimuth: Math.atan2(axis.x, axis.z) + 0.6,
      };
    },
    createFlattenTransition(isFlat) {
      const from = flatness;
      const flattenMilkyWay = milkyWay.createFlattenTransition(isFlat);
      return (progress) => {
        flattenMilkyWay(progress);
        flatness = mix(from, isFlat ? 1 : 0, progress);
      };
    },

    updateObjects(frame) {
      const { origin, cameraDistance, insideTargetId } = frame;
      // shared with other levels, so it is taken back each time
      if (milkyWay.scene.parent !== scene) scene.add(milkyWay.scene);
      milkyWay.updateObjects({ ...frame, insideTargetId: insideTargetId === MILKY_WAY_ID ? SUN_ID : null });

      const center = origin.clone().negate();
      for (const group of [satellites, others]) {
        group.position.copy(center);
        group.scale.y = 1 - flatness;
      }
      satellites.quaternion.copy(milkyWay.galacticFrame());
      milkyWayGlow.setPosition(center);
      milkyWayGlow.setVisibility(MathUtils.smoothstep(cameraDistance, GLOW_HIDDEN_DISTANCE, GLOW_SHOWN_DISTANCE));
      distanceRings.update(center, cameraDistance > MIN_RINGS_DISTANCE);

      for (const { galaxy, label, mesh, spiral } of galaxies.values()) {
        label.position.copy(galaxy.id === MILKY_WAY_ID ? center : anchorOf(galaxy.id).sub(origin));
        const visibility = insideTargetId === galaxy.id ? 0 : 1;
        mesh?.setPosition(label.position);
        mesh?.setVisibility(visibility);
        spiral?.update(label.position, discRotation);
        spiral?.setVisibility(visibility);
      }
      for (const galaxy of galaxies.values()) galaxy.label.isVisible = isLabelShown(galaxy, frame);
    },

    moodOf: () => LOCAL_GROUP_MOOD,
    factsOf(id) {
      const { galaxy } = findGalaxy(id);
      const distance = galaxy.distanceText ?? `rund ${formatNumber(galaxy.galactic[2])} Lichtjahre`;
      return id === MILKY_WAY_ID ? [...galaxy.facts] : [{ label: 'Entfernung von uns', value: distance }, ...galaxy.facts];
    },
  };
}
