import { Color, Group, MathUtils, Scene, Vector3 } from 'three';
import type { Level, LevelFrame, LevelLabel } from '../../engine/level';
import { DEG_TO_RAD, mix } from '../../engine/math';
import { formatNumber } from '../../ui/format';
import { fromCatalog, fromGalactic, lightYears, SUN_POSITION } from '../milky-way/coordinates';
import { SUN_ID } from '../milky-way/data/landmarks';
import { createLandmarkMesh, type LandmarkMesh } from '../milky-way/objects/landmark-mesh';
import { sunOrbits } from '../milky-way/timeline';
import { fetchBytes, fetchRows } from '../shared/fetch-data';
import { LOCAL_GROUP_MOOD, SUPERCLUSTER_MOOD, UNIVERSE_MOOD } from '../shared/moods';
import { isCluster, LANIAKEA_ID } from './data/clusters';
import { BACKGROUND_ID, BACKGROUND_RADIUS, isDistantObject } from './data/distant-objects';
import dwarfGalaxiesUrl from './data/dwarf-galaxies.json?url';
import { MILKY_WAY_ID, type CosmosTarget } from './data/galaxies';
import laniakeaFlowUrl from './data/laniakea-flow.bin?url';
import nearbyGalaxiesUrl from './data/nearby-galaxies.bin?url';
import { COSMOS_REGIONS, LOCAL_GROUP_REGION, OBSERVABLE_UNIVERSE_REGION } from './data/regions';
import { COSMOS_TARGETS } from './data/targets';
import { createBackgroundRadiation } from './objects/background-radiation';
import { createLazyLayers } from './objects/catalog-layer';
import { loadCosmicWeb } from './objects/cosmic-web';
import { createDistanceRings } from './objects/distance-rings';
import { createDwarfGalaxies, type CatalogDwarfGalaxy } from './objects/dwarf-galaxies';
import { createLaniakea, createLaniakeaUniforms } from './objects/laniakea';
import { createNearbyGalaxies } from './objects/nearby-galaxies';
import { loadQuasars } from './objects/quasars';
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
const NEARBY_SHARE_IN_WEB = 0.08;
// and the web makes room for the quasars around it
const UNIVERSE_DISTANCES = [12e6, 45e6] as const;
const WEB_SHARE_IN_UNIVERSE = 0.012;
const QUASARS_LOAD_DISTANCE = 5e6;
const QUASARS_SHOWN_DISTANCES = [7e6, 35e6] as const;
const BACKGROUND_SHOWN_DISTANCES = [15e6, 70e6] as const;
// it is a bright picture, the names in front of it have to stay readable
const BACKGROUND_BRIGHTNESS = { inside: 0.6, selected: 0.45, behindOthers: 0.13 };
const QUASARS_SHARE_BEFORE_BACKGROUND = 0.25;
// where its name stands on its edge
const BACKGROUND_LABEL_DIRECTION = new Vector3(0.55, 0.35, -0.76).normalize();
// from inside a galaxy they are the sky
const INSIDE_NEARBY_VISIBILITY = 0.6;
// a cluster is named once the camera is this far away, as a share of its distance from us
const MIN_CLUSTER_LABEL_SHARE = 0.2;
const MIN_DISTANT_LABEL_SHARE = 0.6;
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
  const cosmicWeb = createLazyLayers(WEB_LOAD_DISTANCE, () => loadCosmicWeb(nearbySpace));
  const quasars = createLazyLayers(QUASARS_LOAD_DISTANCE, () => loadQuasars(nearbySpace));
  const backgroundRadiation = createBackgroundRadiation(scene);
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
        // the other large galaxies make room for the name of the Milky Way
        parentTargetId: target.hostId ?? (target.disc && MILKY_WAY_ID),
        color: target.color,
        position: new Vector3(),
        // a cluster must not cover the galaxies in it or catch their clicks
        radius: isCluster(target.id) || isDistantObject(target.id) ? 0 : radius,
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
    if (insideTargetId === BACKGROUND_ID) return false;
    if (insideTargetId !== null) return insideTargetId !== id && (isCluster(id) || isDistantObject(id) || hostId !== insideTargetId);
    if (id === MILKY_WAY_ID || id === focusId) return true;
    if (id === BACKGROUND_ID) return cameraDistance > BACKGROUND_SHOWN_DISTANCES[0];
    if (isDistantObject(id) && cameraDistance < lightYears(galactic[2]) * MIN_DISTANT_LABEL_SHARE) return false;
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
    // leaves room for a journey that goes on at the edge
    maxDistance: 260e6,
    labels: [...[...sceneTargets.values()].map(({ label }) => label), ...distanceRings.labels],

    rateIndexFor: () => milkyWay.timeline.initialRateIndex,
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
      // it is drawn in front of everything else when seen from its middle
      const isInsideBackground = insideTargetId === BACKGROUND_ID;
      milkyWayFrame.visible = !isInsideBackground && cameraDistance < MAX_MILKY_WAY_DISTANCE;
      milkyWay.updateObjects({ ...frame, insideTargetId: insideTargetId === MILKY_WAY_ID ? SUN_ID : null });

      const center = origin.clone().negate();
      for (const group of [satellites, others, nearbyUniverse]) {
        group.position.copy(center);
        group.scale.y = 1 - flatness;
      }
      satellites.visible = others.visible = !isInsideBackground && cameraDistance < MAX_DWARFS_DISTANCE;
      satellites.quaternion.copy(milkyWay.galacticFrame());
      milkyWayGlow.setPosition(center);
      milkyWayGlow.setVisibility(MathUtils.smoothstep(cameraDistance, GLOW_HIDDEN_DISTANCE, GLOW_SHOWN_DISTANCE));
      distanceRings.update(center, cameraDistance);
      const webAmount = MathUtils.smoothstep(cameraDistance, ...WEB_SHOWN_DISTANCES);
      const universeAmount = MathUtils.smoothstep(cameraDistance, ...UNIVERSE_DISTANCES);
      const isBackgroundSelected = isTargetFocused && focusId === BACKGROUND_ID;
      cosmicWeb.update(
        cameraDistance,
        mix(MIN_WEB_VISIBILITY, 1, webAmount) * mix(1, WEB_SHARE_IN_UNIVERSE, universeAmount),
        deltaSeconds,
      );
      quasars.update(
        cameraDistance,
        MathUtils.smoothstep(cameraDistance, ...QUASARS_SHOWN_DISTANCES) *
          (isBackgroundSelected ? QUASARS_SHARE_BEFORE_BACKGROUND : 1),
        deltaSeconds,
      );
      backgroundRadiation.update(
        center,
        isInsideBackground
          ? BACKGROUND_BRIGHTNESS.inside
          : MathUtils.smoothstep(cameraDistance, ...BACKGROUND_SHOWN_DISTANCES) *
              (isBackgroundSelected ? BACKGROUND_BRIGHTNESS.selected : BACKGROUND_BRIGHTNESS.behindOthers),
        isInsideBackground,
        deltaSeconds,
      );
      nearbyGalaxies.setVisibility(
        (isInsideBackground ? 0 : mix(1, NEARBY_SHARE_IN_WEB, webAmount) * (1 - universeAmount)) *
        // seen from further away, their light must not add up to a white spot
        MathUtils.lerp(1, MIN_FAR_BRIGHTNESS, MathUtils.smoothstep(cameraDistance, ...FAR_DISTANCES)) *
        (insideTargetId === null
          ? mix(MIN_NEARBY_VISIBILITY, 1, MathUtils.smoothstep(cameraDistance, ...NEARBY_SHOWN_DISTANCES))
          : INSIDE_NEARBY_VISIBILITY),
      );

      for (const { target, label, mesh, spiral } of sceneTargets.values()) {
        label.position.copy(target.id === MILKY_WAY_ID ? center : anchorOf(target.id).sub(origin));
        const visibility = insideTargetId === target.id || isInsideBackground ? 0 : 1;
        mesh?.setPosition(label.position);
        mesh?.setVisibility(visibility);
        spiral?.update(label.position, discRotation);
        spiral?.setVisibility(visibility);
      }
      findTarget(BACKGROUND_ID).label.position.addScaledVector(BACKGROUND_LABEL_DIRECTION, lightYears(BACKGROUND_RADIUS));
      for (const sceneTarget of sceneTargets.values()) sceneTarget.label.isVisible = isLabelShown(sceneTarget, frame);

      const isLaniakeaSelected = isTargetFocused && focusId === LANIAKEA_ID;
      const share = laniakeaUniforms.laniakeaShare;
      share.value = MathUtils.damp(
        share.value,
        MathUtils.smoothstep(cameraDistance, ...LANIAKEA_SHOWN_DISTANCES) *
          (1 - universeAmount) *
          (isLaniakeaSelected ? 1 : LANIAKEA_BACKGROUND_SHARE),
        LANIAKEA_FADE_RATE,
        deltaSeconds,
      );
      laniakea.update(findTarget(LANIAKEA_ID).label.position);
    },

    moodOf(_, regionId) {
      if (regionId === LOCAL_GROUP_REGION.id) return LOCAL_GROUP_MOOD;
      return regionId === OBSERVABLE_UNIVERSE_REGION.id ? UNIVERSE_MOOD : SUPERCLUSTER_MOOD;
    },
    factsOf(id) {
      const { target } = findTarget(id);
      const distance = target.distanceText ?? `rund ${formatNumber(target.galactic[2])} Lichtjahre`;
      return id === MILKY_WAY_ID ? [...target.facts] : [{ label: 'Entfernung von uns', value: distance }, ...target.facts];
    },
  };
}
