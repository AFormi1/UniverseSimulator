import { Scene, SphereGeometry, Vector3 } from 'three';
import type { Level, LevelFrame, LevelLabel } from '../../engine/level';
import { DEG_TO_RAD, mix } from '../../engine/math';
import { prefersReducedMotion } from '../../engine/motion';
import { updateRotation, type SpinningBody } from './body-rotation';
import { createBodyState, findState, updateBodyPositions } from './body-state';
import { BODIES, SUN_ID, type CelestialBody } from './data/bodies';
import { HISTORIC_MOMENTS } from './data/moments';
import { moodFor } from './data/moods';
import { HOME_REGION_ID, REGIONS } from './data/regions';
import { DisplayScale } from './display-scale';
import { createClosestApproachFinder, describeBody } from './facts';
import { createAsteroidBelts } from './objects/asteroid-belts';
import { createBodyMeshFactory, type BodyMesh } from './objects/body-mesh';
import { createCometTail } from './objects/comet-tail';
import { createDistanceRings, MAX_LABEL_DISTANCE } from './objects/distance-rings';
import { createOrbitLine, type OrbitLine } from './objects/orbit-line';
import { createPlanetRing, type PlanetRing } from './objects/planet-ring';
import { createStarField } from './objects/star-field';
import { createSunHalo } from './objects/sun-halo';
import { findUpcomingMoments } from './upcoming-moments';

const TIME_RANGE = { minMs: Date.UTC(1600, 0, 1), maxMs: Date.UTC(2399, 11, 31) };

// smallest distance to the parent, as a share of the view height, at which a body is worth showing
const MIN_MOON_SEPARATION = 0.08;
const MIN_LABEL_SEPARATION = 0.07;

const hasMoons = (planet: CelestialBody): boolean => BODIES.some((body) => body.parentId === planet.id);

interface SceneBody extends SpinningBody {
  readonly mesh: BodyMesh;
  readonly orbit?: OrbitLine;
  readonly ring?: PlanetRing;
  readonly label: LevelLabel;
  // below 1 while the body is a neighbour of the one looked at closely
  shrink: number;
  // 0 while a moon is too small to be shown, else 1
  detail: number;
}

export function createSolarSystem(): Level {
  const scene = new Scene();
  const scale = new DisplayScale();
  const sphere = new SphereGeometry(1, 64, 40);
  const createBodyMesh = createBodyMeshFactory(scene, sphere);

  // objects are created in drawing order
  const states = new Map(
    BODIES.map((body): [string, SceneBody] => {
      const mesh = createBodyMesh(body);
      const orbit = body.periodDays ? createOrbitLine(scene, scale.uniforms, body, body.periodDays) : undefined;
      const ring = body.hasRings ? createPlanetRing(scene) : undefined;
      const label: LevelLabel = {
        text: body.name,
        width: body.name.length * 7.5 + 16,
        targetId: body.id,
        color: body.color,
        position: mesh.position,
        radius: 0,
        isVisible: false,
      };
      return [
        body.id,
        {
          ...createBodyState(body),
          mesh,
          orbit,
          ring,
          label,
          rotation: mesh.quaternion,
          spinTimeMs: 0,
          shrink: 1,
          detail: body.parentId ? 0 : 1,
        },
      ];
    }),
  );
  const updateSunHalo = createSunHalo(scene);
  createStarField(scene);
  const updateAsteroidBelts = createAsteroidBelts(scene, scale.uniforms);
  const updateCometTail = createCometTail(scene);
  const distanceRings = createDistanceRings(scene, scale);
  const findClosestApproach = createClosestApproachFinder(TIME_RANGE.maxMs);

  const bodyRadius = (id: string): number => scale.bodyRadius(findState(states, id).body);

  const closeUpRadii = (body: CelestialBody): number => {
    if (body.hasTail) return 60;
    return body.hasRings || body.parentId || hasMoons(body) ? 9 : 7;
  };

  // the closer the camera, the more bodies are shown
  function isWorthShowing(state: SceneBody, parent: SceneBody, minSeparation: number, frame: LevelFrame): boolean {
    const cameraDistance = state.mesh.position.distanceTo(frame.camera.position);
    const viewHeight = 2 * cameraDistance * Math.tan((frame.camera.fov / 2) * DEG_TO_RAD);
    return state.position.distanceTo(parent.position) > viewHeight * minSeparation;
  }

  function isMoonShown(state: SceneBody, planet: SceneBody, focus: CelestialBody, frame: LevelFrame): boolean {
    if (frame.isTargetFocused) {
      if (state.body === focus) return true;
      const isInFocusedSystem = focus === planet.body || focus.parentId === planet.body.id;
      if (!isInFocusedSystem) return false;
    }
    return isWorthShowing(state, planet, MIN_MOON_SEPARATION, frame);
  }

  function updateBody(state: SceneBody, frame: LevelFrame): void {
    const { body, position, mesh, orbit, ring, au } = state;
    const focus = findState(states, frame.focusId).body;
    const planet = body.parentId ? findState(states, body.parentId) : undefined;

    const isNeighbour =
      frame.isTargetFocused &&
      focus.id !== SUN_ID &&
      body !== focus &&
      body.id !== SUN_ID &&
      !body.parentId &&
      focus.parentId !== body.id;
    const easing = prefersReducedMotion ? 1 : Math.min(1, frame.deltaSeconds * 3);
    state.shrink += ((isNeighbour ? 0.3 : 1) - state.shrink) * easing;

    mesh.position.copy(position).sub(frame.origin);
    const isShown = !planet || isMoonShown(state, planet, focus, frame);
    state.detail += (Number(isShown) - state.detail) * easing;

    const radius = scale.bodyRadius(body) * mix(1, state.shrink, scale.enlargement) * state.detail;
    mesh.scale.setScalar(radius);

    const uniforms = mesh.material.uniforms;
    const sunDirection: Vector3 = uniforms.sun.value;
    if (body.id === SUN_ID) sunDirection.set(0, 1, 0);
    else sunDirection.copy(position).negate().normalize();

    updateRotation(state, planet, frame);

    if (ring) {
      const localSun = sunDirection.clone().applyQuaternion(mesh.quaternion.clone().invert());
      uniforms.ls.value.copy(localSun);
      ring.material.uniforms.ls.value.copy(localSun);
      ring.position.copy(mesh.position);
      ring.quaternion.copy(mesh.quaternion);
      ring.scale.setScalar(radius);
    }

    if (orbit) {
      const baseOpacity = body.orbit.source === 'kepler' ? 0.5 : 0.85;
      // the own orbit fades out when coming close, so does the one around the parent of a focused moon
      const focusFade =
        body === focus ? Math.min(1, Math.max(0, (frame.cameraDistance / scale.distance(au.length())) * 6 - 0.4)) : 1;
      const moonFade = focus.parentId === body.id && frame.isTargetFocused ? 0.15 : 1;
      orbit.update(frame.timeMs, baseOpacity * focusFade * moonFade);
    }

    mesh.visible = state.detail > 0.01;
    const isAlwaysNamed = body === focus || body.id === SUN_ID;
    state.label.isVisible =
      isAlwaysNamed ||
      (isShown &&
        frame.cameraDistance < MAX_LABEL_DISTANCE &&
        isWorthShowing(state, planet ?? findState(states, SUN_ID), MIN_LABEL_SEPARATION, frame));
    state.label.radius = radius;
  }

  return {
    viewLabel: '3D-Ansicht des Sonnensystems',
    scene,
    targets: BODIES,
    homeTargetId: SUN_ID,
    regions: REGIONS,
    homeRegionId: HOME_REGION_ID,
    maxDistance: 1200,
    scaleModes: ['Abstände 1:1', 'Alles 1:1'],
    timeRange: TIME_RANGE,
    moments: HISTORIC_MOMENTS,
    timeNote:
      'Positionen berechnet mit Astronomy Engine, Jahre 1600 bis 2399. Pluto, Ceres und Halley laufen auf vereinfachten festen Bahnen. Asteroiden, Sterne und Oberflächen außer der Erde sind illustrativ. Erdbild: NASA.',
    labels: [...[...states.values()].map((state) => state.label), ...distanceRings.labels],
    findUpcomingMoments,

    updatePositions: (timeMs) => updateBodyPositions(states, timeMs, scale),
    positionOf: (id) => findState(states, id).position,
    radiusOf: bodyRadius,

    closeUpPose(id, { azimuth, isNarrow }) {
      const { body, position } = findState(states, id);
      const radius = bodyRadius(id);
      // from higher up a planet hides its moons less, a narrow screen needs more distance to fit them in
      const polarAngle = hasMoons(body) ? 1.05 : 1.28;
      const narrowFactor = hasMoons(body) ? 1.9 : 1.35;
      if (id === SUN_ID) return { distance: radius * 7, polarAngle, azimuth };
      return {
        distance: radius * closeUpRadii(body) * (isNarrow ? narrowFactor : 1),
        polarAngle,
        // looks at the lit side from slightly off the Sun
        azimuth: Math.atan2(-position.x, -position.z) + 0.75,
      };
    },

    // mode 0 is logarithmic, 1 has true distances, 2 also true sizes
    createScaleTransition(mode) {
      const { logAmount, enlargement } = scale;
      return (progress) => {
        scale.logAmount = mix(logAmount, mode ? 0 : 1, progress);
        scale.enlargement = mix(enlargement, mode === 2 ? 0 : 1, progress);
      };
    },

    createFlattenTransition(isFlat) {
      const { flatness } = scale;
      return (progress) => {
        scale.flatness = mix(flatness, isFlat ? 1 : 0, progress);
      };
    },

    updateObjects(frame) {
      updateAsteroidBelts(frame.timeMs);
      for (const state of states.values()) updateBody(state, frame);

      const sun = findState(states, SUN_ID);
      const sunDistance = sun.mesh.position.distanceTo(frame.camera.position);
      updateSunHalo(sun.mesh.position, Math.max(bodyRadius(SUN_ID) * 4.6, sunDistance * 0.035));
      for (const { body, mesh, position, au } of states.values()) {
        if (!body.hasTail) continue;
        updateCometTail({ head: mesh.position, position, distanceAu: au.length(), logAmount: scale.logAmount });
      }
      distanceRings.update(frame.origin, frame.cameraDistance);
    },

    moodOf: (id, regionId) => moodFor(id === null ? null : findState(states, id).body, regionId),
    factsOf: (id, timeMs) => describeBody(states, id, timeMs),
    shortcutOf: (id, timeMs) => findClosestApproach(findState(states, id).body, timeMs),
  };
}
