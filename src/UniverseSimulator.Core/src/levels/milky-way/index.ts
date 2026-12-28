import { Group, MathUtils, Quaternion, Scene, Vector3 } from 'three';
import type { Fact, Level, LevelFrame, LevelLabel } from '../../engine/level';
import { DEG_TO_RAD, mix } from '../../engine/math';
import { formatNumber } from '../../ui/format';
import { MILKY_WAY_MOOD } from '../shared/moods';
import { loadCatalogs, type CatalogStar } from './catalogs';
import { fromAzimuth, fromGalactic, lightYears, SUN_POSITION, toLightYears } from './coordinates';
import { CENTER_ID, LANDMARKS, SUN_ID, type Landmark } from './data/landmarks';
import { MILKY_WAY_REGION } from './data/regions';
import { SPIRAL_ARMS } from './data/spiral-arms';
import { armRadius, createGalaxyMap } from './galaxy-map';
import { createBrightStars } from './objects/bright-stars';
import { createGlowingClouds } from './objects/glowing-clouds';
import { createHaze } from './objects/haze';
import { createLandmarkMesh, type LandmarkMesh } from './objects/landmark-mesh';
import { createStarClusters } from './objects/star-clusters';
import { createStarDust } from './objects/star-dust';
import { GALAXY_TIMELINE, sunOrbits } from './timeline';

// distances to the Sun, as a share of the view height, between which a landmark appears
const LANDMARK_HIDDEN_SEPARATION = 0.03;
const LANDMARK_SHOWN_SEPARATION = 0.06;
// camera distances between which the names of the arms are shown
const ARM_LABEL_MIN_DISTANCE = 35;
const ARM_LABEL_MAX_DISTANCE = 260;
// the haze gets darker where it would outshine everything else: from within the galaxy, in its centre and edge-on
const INSIDE_EXPOSURE = 0.4;
const CENTER_EXPOSURE = 0.06;
const EDGE_ON_EXPOSURE = 0.3;
// camera distance to the target and to the centre at which this no longer matters
const FULL_EXPOSURE_DISTANCE = 60;
const CENTER_GLARE_DISTANCE = 22;
// height of the camera above the plane, as a share of its distance, at which the disc no longer counts as edge-on
const OPEN_VIEW_HEIGHT = 0.5;

// shows the nearest stars, from closer up the view belongs to the solar system
const SUN_VIEW_DISTANCE = 0.05;
// 100 000 years per second, otherwise the galaxy would whirl around a single object
const LANDMARK_RATE_INDEX = 1;
// A neighbour galaxy between the camera and what it looks at fades out, it would cover the Milky Way. The values are
// its distance to the camera, as a share of the camera distance.
const NEIGHBOUR_HIDDEN_DISTANCE = 0.75;
const NEIGHBOUR_SHOWN_DISTANCE = 1.05;
// The pictures are flat, so one that the camera is inside of would only cover everything. The values are distances to
// its middle in radii, a little of it stays.
const SURROUNDING_DIMMED_DISTANCE = 1;
const SURROUNDING_SHOWN_DISTANCE = 2.5;
const SURROUNDING_SHARE = 0.08;
// one landmark stands for both stars
const ALPHA_CENTAURI_HIPPARCOS_IDS = [71681, 71683];
const Y_AXIS = new Vector3(0, 1, 0);

interface SceneLandmark {
  readonly landmark: Landmark;
  // in the scene today and without flattening
  readonly position: Vector3;
  readonly mesh: LandmarkMesh;
  readonly label: LevelLabel;
}

const roundToThousand = (lightYearCount: number): string => formatNumber(Math.round(lightYearCount / 1000) * 1000);

function describe({ landmark, position }: SceneLandmark): Fact[] {
  const facts: Fact[] = [];
  const distance = landmark.galactic[2];
  if (distance) {
    facts.push({ label: 'Entfernung von uns', value: landmark.distanceText ?? `${formatNumber(distance)} Lichtjahre` });
  }
  if (landmark.id !== CENTER_ID) {
    facts.push({ label: 'Bis zum Zentrum', value: `rund ${roundToThousand(toLightYears(position.length()))} Lichtjahre` });
  }
  return [...facts, ...landmark.facts];
}

export async function createMilkyWay(): Promise<Level> {
  const catalogs = await loadCatalogs();
  const map = createGalaxyMap();
  const scene = new Scene();
  const viewHeight = { value: 1 };
  // 1 = flat for the 2D view
  let flatness = 0;
  // around the y axis, 0 today
  let rotation = 0;

  const haze = createHaze(scene, map, viewHeight);
  const galaxy = new Group();
  const sunNeighbourhood = new Group();
  sunNeighbourhood.position.copy(SUN_POSITION);
  galaxy.add(sunNeighbourhood);
  scene.add(galaxy);
  const setDustEdgeOn = createStarDust(galaxy, map);
  createGlowingClouds(galaxy, map, catalogs.starFormingRegions, viewHeight);
  createStarClusters(sunNeighbourhood, catalogs);
  const hasLandmark = ([, , , , , hipparcosId]: CatalogStar): boolean =>
    ALPHA_CENTAURI_HIPPARCOS_IDS.includes(hipparcosId);
  createBrightStars(sunNeighbourhood, catalogs.brightStars.filter((star) => !hasLandmark(star)));

  const landmarks = new Map(
    LANDMARKS.map((landmark, index): [string, SceneLandmark] => {
      const fromSun = fromGalactic(...landmark.galactic);
      const label: LevelLabel = {
        text: landmark.name,
        width: landmark.name.length * 7.5 + 16,
        targetId: landmark.id,
        color: landmark.color,
        position: new Vector3(),
        radius: lightYears(landmark.radius),
        isVisible: false,
      };
      const style = { ...landmark, radius: lightYears(landmark.radius) };
      const mesh = createLandmarkMesh(sunNeighbourhood, style, fromSun, index);
      return [landmark.id, { landmark, position: fromSun.clone().add(SUN_POSITION), mesh, label }];
    }),
  );
  const armLabels = SPIRAL_ARMS.flatMap((arm) => {
    if (!arm.name || arm.labelAzimuth === undefined) return [];
    const label: LevelLabel = {
      text: arm.name,
      width: arm.name.length * 6.5 + 14,
      targetId: null,
      className: 'scale-mark',
      position: new Vector3(),
      radius: 0,
      isVisible: false,
    };
    return { label, position: fromAzimuth(arm.labelAzimuth * DEG_TO_RAD, armRadius(arm, arm.labelAzimuth)) };
  });

  const findLandmark = (id: string): SceneLandmark => {
    const landmark = landmarks.get(id);
    if (!landmark) throw new Error(`Unknown landmark: ${id}`);
    return landmark;
  };

  function place(position: Vector3): Vector3 {
    const placed = position.clone().applyAxisAngle(Y_AXIS, rotation);
    placed.y *= 1 - flatness;
    return placed;
  }

  // seen from far away everything near the Sun would lie on top of it
  function visibilityOf({ landmark, label }: SceneLandmark, sunPosition: Vector3, frame: LevelFrame): number {
    if (frame.insideTargetId === landmark.id) return 0;
    if (landmark.id === SUN_ID || landmark.id === frame.focusId || frame.insideTargetId !== null) return 1;
    const viewHeightThere =
      2 * sunPosition.distanceTo(frame.camera.position) * Math.tan((frame.camera.fov / 2) * DEG_TO_RAD);
    const separation = label.position.distanceTo(sunPosition) / viewHeightThere;
    const ownDistance = label.position.distanceTo(frame.camera.position);
    const outsideShare = MathUtils.smoothstep(
      ownDistance / label.radius,
      SURROUNDING_DIMMED_DISTANCE,
      SURROUNDING_SHOWN_DISTANCE,
    );
    const visibility =
      MathUtils.smoothstep(separation, LANDMARK_HIDDEN_SEPARATION, LANDMARK_SHOWN_SEPARATION) *
      mix(SURROUNDING_SHARE, 1, outsideShare);
    if (landmark.look !== 'galaxy') return visibility;
    const nearness = ownDistance / (frame.cameraDistance || 1);
    return visibility * MathUtils.smoothstep(nearness, NEIGHBOUR_HIDDEN_DISTANCE, NEIGHBOUR_SHOWN_DISTANCE);
  }

  return {
    id: 'milky-way',
    viewLabel: '3D-Ansicht der Milchstraße',
    scene,
    targets: LANDMARKS,
    homeTargetId: CENTER_ID,
    regions: [MILKY_WAY_REGION],
    homeRegionId: MILKY_WAY_REGION.id,
    maxDistance: 900,
    hasSkyMap: false,
    scaleModes: [],
    timeline: GALAXY_TIMELINE,
    labels: [...[...landmarks.values()].map(({ label }) => label), ...armLabels.map(({ label }) => label)],

    rateIndexFor: (id) => (id === null || id === CENTER_ID ? GALAXY_TIMELINE.initialRateIndex : LANDMARK_RATE_INDEX),
    galacticFrame: () => new Quaternion().setFromAxisAngle(Y_AXIS, rotation),
    lightYearsAt: toLightYears,
    radiusAt: lightYears,

    updatePositions(timeMs) {
      // clockwise when seen from the north
      rotation = -sunOrbits(timeMs) * 2 * Math.PI;
    },
    anchorOf: (id) => place(findLandmark(id).position),
    radiusOf: (id) => lightYears(findLandmark(id).landmark.radius),
    rotationOf: () => null,
    horizonOf: () => null,
    closeUpPose(id, { azimuth, isNarrow }) {
      const { landmark } = findLandmark(id);
      if (id === SUN_ID) return { distance: SUN_VIEW_DISTANCE, polarAngle: 1.2, azimuth };
      return { distance: lightYears(landmark.radius) * (isNarrow ? 9 : 6), polarAngle: 1.2, azimuth };
    },

    createScaleTransition: () => () => {},
    createFlattenTransition(isFlat) {
      const from = flatness;
      return (progress) => {
        flatness = mix(from, isFlat ? 1 : 0, progress);
      };
    },

    updateObjects(frame) {
      const { camera, origin, cameraDistance } = frame;
      galaxy.position.copy(origin).negate();
      galaxy.scale.y = 1 - flatness;
      galaxy.rotation.y = rotation;
      const { smoothstep } = MathUtils;
      const outsideShare = smoothstep(cameraDistance, 0, FULL_EXPOSURE_DISTANCE);
      const heightShare = Math.abs(camera.position.y) / (cameraDistance || 1);
      const edgeOn = outsideShare * (1 - smoothstep(heightShare, 0, OPEN_VIEW_HEIGHT));
      const centerDistance = camera.position.distanceTo(galaxy.position);
      const exposure =
        mix(INSIDE_EXPOSURE, 1, outsideShare) *
        mix(1, EDGE_ON_EXPOSURE, edgeOn) *
        mix(CENTER_EXPOSURE, 1, smoothstep(centerDistance, 0, CENTER_GLARE_DISTANCE));
      haze.update(camera, origin, rotation, exposure);
      setDustEdgeOn(edgeOn);

      for (const { label, position } of landmarks.values()) label.position.copy(place(position)).sub(origin);
      const sunPosition = findLandmark(SUN_ID).label.position;
      for (const landmark of landmarks.values()) {
        const visibility = visibilityOf(landmark, sunPosition, frame);
        landmark.mesh.setVisibility(visibility);
        landmark.label.isVisible = visibility > 0.5;
      }
      for (const { label, position } of armLabels) {
        label.position.copy(place(position)).sub(origin);
        label.isVisible = cameraDistance > ARM_LABEL_MIN_DISTANCE && cameraDistance < ARM_LABEL_MAX_DISTANCE;
      }
    },

    moodOf: () => MILKY_WAY_MOOD,
    factsOf: (id) => describe(findLandmark(id)),
    shortcutOf: () => null,
  };
}
