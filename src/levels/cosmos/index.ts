import { Color, Group, MathUtils, Scene, Vector3 } from 'three';
import type { Level, LevelFrame, LevelLabel } from '../../engine/level';
import { DEG_TO_RAD, mix } from '../../engine/math';
import { formatNumber } from '../../ui/format';
import { fromCatalog, fromGalactic, lightYears, SUN_POSITION } from '../milky-way/coordinates';
import { SUN_ID } from '../milky-way/data/landmarks';
import { createLandmarkMesh, type LandmarkMesh } from '../milky-way/objects/landmark-mesh';
import { sunOrbits } from '../milky-way/timeline';
import { fetchBytes, fetchRows } from '../shared/fetch-data';
import { LOCAL_GROUP_MOOD, SUPERCLUSTER_MOOD } from '../shared/moods';
import { isCluster, LANIAKEA_ID } from './data/clusters';
import cosmicWebFillingUrl from './data/cosmic-web-filling.bin?url';
import cosmicWebUrl from './data/cosmic-web.bin?url';
import dwarfGalaxiesUrl from './data/dwarf-galaxies.json?url';
import { MILKY_WAY_ID, type CosmosTarget } from './data/galaxies';
import laniakeaFlowUrl from './data/laniakea-flow.bin?url';
import nearbyGalaxiesUrl from './data/nearby-galaxies.bin?url';
import { COSMOS_REGIONS, LOCAL_GROUP_REGION } from './data/regions';
import { COSMOS_TARGETS } from './data/targets';
import { createCosmicWeb, FILLING_LOOK, MEASURED_LOOK, type CosmicWeb } from './objects/cosmic-web';
import { createDistanceRings } from './objects/distance-rings';
import { createDwarfGalaxies, type CatalogDwarfGalaxy } from './objects/dwarf-galaxies';
import { createLaniakea, createLaniakeaUniforms } from './objects/laniakea';
import { createNearbyGalaxies } from './objects/nearby-galaxies';
import { createSpiralGalaxy, type SpiralGalaxy } from './objects/spiral-galaxy';

// distance to its host, as a share of the view height, from which on a small galaxy is named
const MIN_LABEL_SEPARATION = 0.05;
// small enough for the passage into the Milky Way
const MILKY_WAY_VIEW_DISTANCE = 600;
// camera distances between which a glow takes over from the detailed picture of the Milky Way
const GLOW_HIDDEN_DISTANCE = 3000;
const GLOW_SHOWN_DISTANCE = 12000;
const GLOW_RADIUS = 14;
// from here on the whole Milky Way is smaller than a pixel
const MAX_MILKY_WAY_DISTANCE = 150e3;
const MAX_DWARFS_DISTANCE = 40e3;
// the Local Group gives way to the many galaxies around it, which are only hinted at before
const NEARBY_SHOWN_DISTANCES = [6e3, 60e3] as const;
const MIN_NEARBY_VISIBILITY = 0.12;
const FAR_DISTANCES = [600e3, 2e6] as const;
const MIN_FAR_BRIGHTNESS = 0.4;
// they make room for the cosmic web, which goes on where their catalogue ends
const WEB_SHOWN_DISTANCES = [2e6, 5e6] as const;
const WEB_LOAD_DISTANCE = 700e3;
const MIN_WEB_VISIBILITY = 0.15;
const MIN_SHOWN_WEB_SHARE = 0.005;
const NEARBY_SHARE_IN_WEB = 0.08;
// how fast the web appears once it is loaded, per second
const WEB_FADE_RATE = 2;
// from inside a galaxy they are the sky
const INSIDE_NEARBY_VISIBILITY = 0.6;
// a cluster is named once the camera is this far away, as a share of its distance from us
const MIN_CLUSTER_LABEL_SHARE = 0.2;
const LANIAKEA_SHOWN_DISTANCES = [150e3, 500e3] as const;
// while something else is selected
const LANIAKEA_BACKGROUND_SHARE = 0.75;
// how fast it lights up, per second
const LANIAKEA_FADE_RATE = 3;

interface SceneTarget {
  readonly target: CosmosTarget;
  // in the scene today and without flattening
  readonly position: Vector3;
  readonly label: LevelLabel;
  readonly mesh?: LandmarkMesh;
  readonly spiral?: SpiralGalaxy;
}

// Everything beyond the Milky Way, in the same axes and units. The Milky Way itself is drawn by its own level.
export async function createCosmos(milkyWay: Level): Promise<Level> {
  const [dwarfGalaxies, nearbyCatalog, laniakeaFlow] = await Promise.all([
    fetchRows<CatalogDwarfGalaxy>(dwarfGalaxiesUrl),
    fetchBytes(nearbyGalaxiesUrl),
    fetchBytes(laniakeaFlowUrl),
  ]);
  const scene = new Scene();
  // the same as behind the Milky Way, the renderer writes colours as they are
  scene.background = new Color().setStyle('#08070b', 'srgb-linear');
  // 1 = flat for the 2D view
  let flatness = 0;
  let discRotation = 0;

  // hides the picture here only, other levels show the same one
  const milkyWayFrame = new Group();
  scene.add(milkyWayFrame);
  const distanceRings = createDistanceRings(scene);
  // turns around the galactic centre, while its content has its origin at the Sun
  const createCatalogGroup = (fill: (aroundSun: Group) => void): Group => {
    const aroundSun = new Group();
    aroundSun.position.copy(SUN_POSITION);
    fill(aroundSun);
    const group = new Group().add(aroundSun);
    scene.add(group);
    return group;
  };
  const isNearMilkyWay = ([, , , , , , isNear]: CatalogDwarfGalaxy): boolean => isNear === 1;
  // they turn with the Milky Way, like everything in its own level
  const satellites = createCatalogGroup((aroundSun) =>
    createDwarfGalaxies(aroundSun, dwarfGalaxies.filter(isNearMilkyWay)),
  );
  const others = createCatalogGroup((aroundSun) =>
    createDwarfGalaxies(aroundSun, dwarfGalaxies.filter((row) => !isNearMilkyWay(row))),
  );
  const laniakeaUniforms = createLaniakeaUniforms();
  const nearbySpace = new Group();
  const nearbyUniverse = createCatalogGroup((aroundSun) => aroundSun.add(nearbySpace));
  const nearbyGalaxies = createNearbyGalaxies(nearbySpace, nearbyCatalog, laniakeaUniforms);
  const laniakea = createLaniakea(scene, nearbySpace, laniakeaFlow, laniakeaUniforms);
  // large and only needed far out, so nothing waits for it
  const webs: CosmicWeb[] = [];
  let webShare = 0;
  let webLoading: 'none' | 'requested' | 'failed' = 'none';
  async function loadCosmicWeb(): Promise<void> {
    webLoading = 'requested';
    try {
      const [measured, filling] = await Promise.all([cosmicWebUrl, cosmicWebFillingUrl].map(fetchBytes));
      webs.push(
        createCosmicWeb(nearbySpace, measured, MEASURED_LOOK),
        createCosmicWeb(nearbySpace, filling, FILLING_LOOK),
      );
    } catch (error) {
      // tried again the next time the camera gets there
      webLoading = 'failed';
      console.error(error);
    }
  }
  const milkyWayGlow = createLandmarkMesh(
    scene,
    { radius: GLOW_RADIUS, look: 'elliptical', color: '#ffe2b0' },
    new Vector3(),
    0,
  );

  const sceneTargets = new Map(
    COSMOS_TARGETS.map((target, index): [string, SceneTarget] => {
      const radius = lightYears(target.radius);
      const position = fromGalactic(...target.galactic).add(SUN_POSITION);
      const label: LevelLabel = {
        text: target.name,
        width: target.name.length * 7.5 + 16,
        targetId: target.id,
        parentTargetId: target.hostId,
        color: target.color,
        position: new Vector3(),
        // a cluster must not cover the galaxies in it or catch their clicks
        radius: isCluster(target.id) ? 0 : radius,
        isVisible: true,
      };
      const { disc, look, color, isDrawnElsewhere } = target;
      if (isDrawnElsewhere) return [target.id, { target, position, label }];
      if (disc) {
        const spiral = createSpiralGalaxy(scene, { radius: target.radius, color, disc }, index);
        return [target.id, { target, position, label, spiral }];
      }
      const mesh = createLandmarkMesh(scene, { radius, look, color }, position, index);
      return [target.id, { target, position, label, mesh }];
    }),
  );

  const findTarget = (id: string): SceneTarget => {
    const target = sceneTargets.get(id);
    if (!target) throw new Error(`Unknown target: ${id}`);
    return target;
  };

  const turnsWithMilkyWay = ({ id, hostId }: CosmosTarget): boolean => id === MILKY_WAY_ID || hostId === MILKY_WAY_ID;

  // the Milky Way is followed at the place of the Sun, which is where zooming in leads
  function anchorOf(id: string): Vector3 {
    const { target, position } = findTarget(id);
    const placed = position.clone();
    if (turnsWithMilkyWay(target)) placed.applyQuaternion(milkyWay.galacticFrame());
    placed.y *= 1 - flatness;
    return placed;
  }

  function isLabelShown(
    { target: { id, hostId = MILKY_WAY_ID, galactic }, label }: SceneTarget,
    { camera, cameraDistance, focusId, insideTargetId }: LevelFrame,
  ): boolean {
    if (insideTargetId !== null) return insideTargetId !== id && (isCluster(id) || hostId !== insideTargetId);
    if (id === MILKY_WAY_ID || id === focusId) return true;
    if (isCluster(id) && cameraDistance < lightYears(galactic[2]) * MIN_CLUSTER_LABEL_SHARE) return false;
    const hostPosition = findTarget(hostId).label.position;
    const viewHeight = 2 * hostPosition.distanceTo(camera.position) * Math.tan((camera.fov / 2) * DEG_TO_RAD);
    return label.position.distanceTo(hostPosition) > viewHeight * MIN_LABEL_SEPARATION;
  }

  return {
    ...milkyWay,
    id: 'cosmos',
    viewLabel: '3D-Ansicht der Galaxien rund um die Milchstraße',
    scene,
    targets: COSMOS_TARGETS,
    homeTargetId: MILKY_WAY_ID,
    regions: COSMOS_REGIONS,
    homeRegionId: LOCAL_GROUP_REGION.id,
    maxDistance: 16e6,
    labels: [...[...sceneTargets.values()].map(({ label }) => label), ...distanceRings.labels],

    updatePositions(timeMs) {
      milkyWay.updatePositions(timeMs);
      // illustrative, as fast as the Milky Way
      discRotation = sunOrbits(timeMs) * 2 * Math.PI;
    },
    anchorOf,
    radiusOf: (id) => lightYears(findTarget(id).target.radius),
    closeUpPose(id, { azimuth, isNarrow }) {
      const { target } = findTarget(id);
      if (id === MILKY_WAY_ID) return { distance: MILKY_WAY_VIEW_DISTANCE, polarAngle: 1.02, azimuth };
      const radius = lightYears(target.radius) * (isNarrow ? 1.5 : 1);
      if (!target.disc) return { distance: radius * (target.closeUpRadii ?? 6), polarAngle: 1.2, azimuth };
      // from above the disc, but not straight, so that its tilt can be seen
      const axis = fromCatalog(target.disc.spinAxis).normalize();
      if (axis.y < 0) axis.negate();
      return {
        distance: radius * 4,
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
      const { origin, cameraDistance, deltaSeconds, focusId, isTargetFocused, insideTargetId } = frame;
      // shared with other levels, so it is taken back each time
      if (milkyWay.scene.parent !== milkyWayFrame) milkyWayFrame.add(milkyWay.scene);
      milkyWayFrame.visible = cameraDistance < MAX_MILKY_WAY_DISTANCE;
      milkyWay.updateObjects({ ...frame, insideTargetId: insideTargetId === MILKY_WAY_ID ? SUN_ID : null });

      const center = origin.clone().negate();
      for (const group of [satellites, others, nearbyUniverse]) {
        group.position.copy(center);
        group.scale.y = 1 - flatness;
      }
      satellites.visible = others.visible = cameraDistance < MAX_DWARFS_DISTANCE;
      satellites.quaternion.copy(milkyWay.galacticFrame());
      milkyWayGlow.setPosition(center);
      milkyWayGlow.setVisibility(MathUtils.smoothstep(cameraDistance, GLOW_HIDDEN_DISTANCE, GLOW_SHOWN_DISTANCE));
      distanceRings.update(center, cameraDistance);
      if (cameraDistance < WEB_LOAD_DISTANCE && webLoading === 'failed') webLoading = 'none';
      if (cameraDistance > WEB_LOAD_DISTANCE && webLoading === 'none') void loadCosmicWeb();
      const webAmount = MathUtils.smoothstep(cameraDistance, ...WEB_SHOWN_DISTANCES);
      const wantedWebShare = cameraDistance < WEB_LOAD_DISTANCE ? 0 : mix(MIN_WEB_VISIBILITY, 1, webAmount);
      if (webs.length) webShare = MathUtils.damp(webShare, wantedWebShare, WEB_FADE_RATE, deltaSeconds);
      for (const web of webs) web.setVisibility(webShare < MIN_SHOWN_WEB_SHARE ? 0 : webShare);
      nearbyGalaxies.setVisibility(
        mix(1, NEARBY_SHARE_IN_WEB, webAmount) *
        // seen from further away, their light must not add up to a white spot
        MathUtils.lerp(1, MIN_FAR_BRIGHTNESS, MathUtils.smoothstep(cameraDistance, ...FAR_DISTANCES)) *
        (insideTargetId === null
          ? mix(MIN_NEARBY_VISIBILITY, 1, MathUtils.smoothstep(cameraDistance, ...NEARBY_SHOWN_DISTANCES))
          : INSIDE_NEARBY_VISIBILITY),
      );

      for (const { target, label, mesh, spiral } of sceneTargets.values()) {
        label.position.copy(target.id === MILKY_WAY_ID ? center : anchorOf(target.id).sub(origin));
        const visibility = insideTargetId === target.id ? 0 : 1;
        mesh?.setPosition(label.position);
        mesh?.setVisibility(visibility);
        spiral?.update(label.position, discRotation);
        spiral?.setVisibility(visibility);
      }
      for (const sceneTarget of sceneTargets.values()) sceneTarget.label.isVisible = isLabelShown(sceneTarget, frame);

      const isLaniakeaSelected = isTargetFocused && focusId === LANIAKEA_ID;
      const share = laniakeaUniforms.laniakeaShare;
      share.value = MathUtils.damp(
        share.value,
        MathUtils.smoothstep(cameraDistance, ...LANIAKEA_SHOWN_DISTANCES) *
          (isLaniakeaSelected ? 1 : LANIAKEA_BACKGROUND_SHARE),
        LANIAKEA_FADE_RATE,
        deltaSeconds,
      );
      laniakea.update(findTarget(LANIAKEA_ID).label.position);
    },

    moodOf: (_, regionId) => (regionId === LOCAL_GROUP_REGION.id ? LOCAL_GROUP_MOOD : SUPERCLUSTER_MOOD),
    factsOf(id) {
      const { target } = findTarget(id);
      const distance = target.distanceText ?? `rund ${formatNumber(target.galactic[2])} Lichtjahre`;
      return id === MILKY_WAY_ID ? [...target.facts] : [{ label: 'Entfernung von uns', value: distance }, ...target.facts];
    },
  };
}
