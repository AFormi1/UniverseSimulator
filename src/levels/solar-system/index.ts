import { Scene, SphereGeometry, Vector3 } from 'three';
import type { Level, LevelFrame, LevelLabel } from '../../engine/level';
import { mix } from '../../engine/math';
import { prefersReducedMotion } from '../../engine/motion';
import { createBodyState, findState, updateBodyPositions, type BodyState } from './body-state';
import { BODIES, EARTH_ID, SUN_ID, type CelestialBody } from './data/bodies';
import { HISTORIC_MOMENTS } from './data/moments';
import { DisplayScale } from './display-scale';
import { rotationAt } from './ephemeris';
import { createClosestApproachFinder, describeBody } from './facts';
import { createAsteroidBelts } from './objects/asteroid-belts';
import { createBodyMeshFactory, type BodyMesh } from './objects/body-mesh';
import { createCometTail } from './objects/comet-tail';
import { createDistanceRings } from './objects/distance-rings';
import { createLightPulse } from './objects/light-pulse';
import { createOrbitLine, type OrbitLine } from './objects/orbit-line';
import { createPlanetRing, type PlanetRing } from './objects/planet-ring';
import { createStarField } from './objects/star-field';
import { createSunHalo } from './objects/sun-halo';
import { findUpcomingMoments } from './upcoming-moments';

const TIME_RANGE = { minMs: Date.UTC(1600, 0, 1), maxMs: Date.UTC(2399, 11, 31) };

interface SceneBody extends BodyState {
  readonly mesh: BodyMesh;
  readonly orbit?: OrbitLine;
  readonly ring?: PlanetRing;
  readonly label: LevelLabel;
  // below 1 while the body is a neighbour of the one looked at closely
  shrink: number;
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
      return [body.id, { ...createBodyState(body), mesh, orbit, ring, label, shrink: 1 }];
    }),
  );
  const updateSunHalo = createSunHalo(scene);
  createStarField(scene);
  const updateAsteroidBelts = createAsteroidBelts(scene, scale.uniforms);
  const updateCometTail = createCometTail(scene);
  const distanceRings = createDistanceRings(scene, scale);
  const lightPulse = createLightPulse(scene, scale, sphere, states);
  const findClosestApproach = createClosestApproachFinder(TIME_RANGE.maxMs);

  const bodyRadius = (id: string): number => scale.bodyRadius(findState(states, id).body);

  const closeUpRadii = (body: CelestialBody): number => {
    if (body.hasTail) return 60;
    return body.hasRings || body.parentId || body.id === EARTH_ID ? 9 : 7;
  };

  function updateBody(state: SceneBody, frame: LevelFrame): void {
    const { body, position, mesh, orbit, ring, au } = state;
    const focus = findState(states, frame.focusId).body;

    const isNeighbour =
      frame.isCardOpen &&
      focus.id !== SUN_ID &&
      body !== focus &&
      body.id !== SUN_ID &&
      !body.parentId &&
      focus.parentId !== body.id;
    const easing = prefersReducedMotion ? 1 : Math.min(1, frame.deltaSeconds * 3);
    state.shrink += ((isNeighbour ? 0.3 : 1) - state.shrink) * easing;

    const radius = scale.bodyRadius(body) * mix(1, state.shrink, scale.enlargement);
    mesh.position.copy(position).sub(frame.origin);
    mesh.scale.setScalar(radius);

    const uniforms = mesh.material.uniforms;
    const sunDirection: Vector3 = uniforms.sun.value;
    if (body.id === SUN_ID) sunDirection.set(0, 1, 0);
    else sunDirection.copy(position).negate().normalize();

    // only planets and the Earth's moon have a known rotation axis
    if (body.orbit.source === 'planet' || body.orbit.source === 'earth-moon') {
      mesh.quaternion.copy(rotationAt(body.id, frame.spinTimeMs));
    }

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
      const moonFade = focus.parentId === body.id && frame.isCardOpen ? 0.15 : 1;
      orbit.update(frame.timeMs, baseOpacity * focusFade * moonFade);
    }

    // moons only show while their system is looked at
    const isShown =
      !body.parentId || ((focus.id === body.parentId || focus.parentId === body.parentId) && frame.isCardOpen);
    mesh.visible = isShown;
    state.label.isVisible = isShown;
    state.label.radius = radius;
  }

  return {
    viewLabel: '3D-Ansicht des Sonnensystems',
    scene,
    targets: BODIES,
    homeTargetId: SUN_ID,
    overviewRadius: 31,
    maxDistance: 400,
    scaleModes: ['Übersicht', 'Abstände 1:1', 'Alles 1:1'],
    timeRange: TIME_RANGE,
    moments: HISTORIC_MOMENTS,
    timeNote:
      'Positionen berechnet mit Astronomy Engine, Jahre 1600 bis 2399. Pluto, Ceres und Halley laufen auf vereinfachten festen Bahnen. Asteroiden, Sterne und Oberflächen außer der Erde sind illustrativ. Erdbild: NASA.',
    action: {
      label: 'Lichtpuls',
      title: 'Einen Lichtblitz von der Sonne losschicken',
      message: 'Lichtblitz gestartet: 300 000 km pro Sekunde, 1 Stunde pro Sekunde abgespielt',
      rateIndex: 2,
      start: (timeMs) => lightPulse.start(timeMs),
    },
    labels: [...[...states.values()].map((state) => state.label), ...distanceRings.labels],
    findUpcomingMoments,

    updatePositions: (timeMs) => updateBodyPositions(states, timeMs, scale),
    positionOf: (id) => findState(states, id).position,
    radiusOf: bodyRadius,

    closeUpPose(id, { azimuth, isNarrow }) {
      const { body, position } = findState(states, id);
      const radius = bodyRadius(id);
      const polarAngle = 1.28;
      if (id === SUN_ID) return { distance: radius * 7, polarAngle, azimuth };
      return {
        distance: radius * closeUpRadii(body) * (isNarrow ? 1.35 : 1),
        polarAngle,
        // looks at the lit side from slightly off the Sun
        azimuth: Math.atan2(-position.x, -position.z) + 0.75,
      };
    },

    // mode 0 is the overview, 1 has true distances, 2 also true sizes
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
      distanceRings.update(frame.origin);
      lightPulse.update(frame.timeMs, sun.mesh.position, frame.notify);
    },

    factsOf: (id, timeMs) => describeBody(states, id, timeMs),
    shortcutOf: (id, timeMs) => findClosestApproach(findState(states, id).body, timeMs),
    handleTimeJump: () => lightPulse.stop(),
  };
}
