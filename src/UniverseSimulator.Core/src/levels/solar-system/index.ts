import { MathUtils, Scene, SphereGeometry, Vector3, type Quaternion } from 'three';
import { OVERVIEW_POLAR_ANGLE } from '../../engine/camera-rig';
import { CALENDAR_RATES } from '../../engine/clock';
import type { Level, LevelFrame, LevelLabel } from '../../engine/level';
import { DAY_MS, DEG_TO_RAD, mix } from '../../engine/math';
import { prefersReducedMotion } from '../../engine/motion';
import type { Obstacle } from '../../engine/ship';
import { formatDate, formatWeekdayTime } from '../../ui/format';
import { LIGHT_YEAR_AU } from '../shared/units';
import { updateRotation, type SpinningBody } from './body-rotation';
import { createBodyState, findState, updateBodyPositions, type BodyState } from './body-state';
import { BODIES, EARTH_ID, SUN_ID, type CelestialBody } from './data/bodies';
import { HISTORIC_MOMENTS } from './data/moments';
import { moodFor } from './data/moods';
import { PROBES } from './data/probes';
import { HOME_REGION_ID, REGIONS } from './data/regions';
import { isInOrbit, SATELLITES } from './data/satellites';
import { SITES } from './data/sites';
import { OORT_CLOUD_ID, ZONES } from './data/zones';
import { DisplayScale } from './display-scale';
import {
  createClosestApproachFinder,
  describeBody,
  describeProbe,
  describeSatellite,
  describeSite,
  landingShortcut,
  launchShortcut,
} from './facts';
import { AU_KM, rotationAt } from './ephemeris';
import { GALACTIC_FRAME } from './galactic-frame';
import { horizonFrame } from './horizon-frame';
import { createAsteroidBelts } from './objects/asteroid-belts';
import { createBodyMeshFactory, refineWhenClose, type BodyMesh } from './objects/body-mesh';
import { createCometTail } from './objects/comet-tail';
import { createDistanceRings, MAX_LABEL_DISTANCE } from './objects/distance-rings';
import { createHorizon } from './objects/horizon';
import { createOortCloud } from './objects/oort-cloud';
import { createOrbitLine, type OrbitLine } from './objects/orbit-line';
import { createPlanetRing, type PlanetRing } from './objects/planet-ring';
import { createProbeScene, type ProbeScene } from './objects/probe-scene';
import { createSatelliteScene } from './objects/satellite-scene';
import type { Companion } from './objects/companion';
import { createSiteScene } from './objects/site-scene';
import { createSkyMap } from './objects/sky-map';
import { createStarField } from './objects/star-field';
import { createSurfaceMap, type SurfaceMap } from './objects/surface-map';
import { createSunHalo } from './objects/sun-halo';
import { createZoneLabel } from './objects/zone-label';
import { findUpcomingMoments } from './upcoming-moments';

const TIME_RANGE = { minMs: Date.UTC(1600, 0, 1), maxMs: Date.UTC(2399, 11, 31) };

// smallest distance to the parent, as a share of the view height, at which a body is worth showing
const MIN_MOON_SEPARATION = 0.025;
// the same for all moons, so that those far from their planet do not show much earlier; in radii of the Earth's orbit
const MAX_MOON_VIEW_HEIGHT = 2.73;
// a visible moon stays until it is clearly beyond the limits, so it does not blink there
const KEEP_SHOWN_FACTOR = 0.85;
// camera distances, in distances between moon and planet, between which the view moves from the moon to its planet
const MOON_CENTERED_DISTANCE = 2;
const PLANET_CENTERED_DISTANCE = 5;
const MIN_LABEL_SEPARATION = 0.07;
// the same as for moons, but satellites only appear around a large Earth
const MIN_SATELLITE_SEPARATION = 0.08;
// up to this camera distance, in radii of its orbit or its world, the view turns with a satellite or a landing site
const TURNING_VIEW_DISTANCE = 2;
// radius of a world, as a share of the view height, from which its landing sites are shown
const MIN_WORLD_SIZE = 0.13;
// a little light at night around the landing site that is looked at
const LAMP_LIGHT = 0.55;
// height of the first look from a landing site if there is only ground in the interesting direction
const MIN_FIRST_LOOK_HEIGHT = 0.12;
const NEIGHBOUR_SHRINK = 0.3;
// camera distances, in orbit radii of the focused body, between which all orbits appear
const ORBITS_HIDDEN_DISTANCE = 0.4;
const ORBITS_SHOWN_DISTANCE = 1;
// sizes of an orbit, as a share of the view height, between which it appears
const ORBIT_HIDDEN_SIZE = 0.02;
const ORBIT_SHOWN_SIZE = 0.06;
// the fastest spin that is good to watch from close by
const MAX_WATCHED_TURNS_PER_SECOND = 0.12;
const INITIAL_RATE_INDEX = 4;
// a focused body further from the middle than this share of the camera distance has been moved away by the user
const MAX_CENTERED_OFFSET = 0.3;
// camera distance to a zone, in its radii, at which all of it fits in
const ZONE_VIEW_RADII = 2.5;
// how close the camera gets while a zone is focused, as a share of its radius: right up to the Sun, also in the smallest
const ZONE_CORE_SHARE = 0.11;
// largest radius of a planet that a probe passes, as a share of the distance between both
const MAX_PASSED_RADIUS = 0.2;
// camera distance to a probe, in distances between the probe and the nearest planet, at which both fit in
const PROBE_VIEW_DISTANCE = 2.9;
// in AU, only limits the zoom
const PROBE_RADIUS = 1e-7;

// how far a ship gets from the Sun, in AU: a little beyond Pluto
const FLIGHT_RADIUS = 45;
// otherwise nobody could catch up with them while the time runs faster
const SATELLITE_GRIP = 4;
const SATELLITE_PURSUIT_RANGE = 25000 / AU_KM;
// The real Moon would mostly be out of the picture of the Earth. From its middle to the Moon, in its radii.
const BACKGROUND_MOON_DISTANCE = 1.36;
// see createScaleTransition
const TRUE_SCALE_MODE = 2;

const viewHeightAt = (distance: number, frame: LevelFrame): number =>
  2 * distance * Math.tan((frame.camera.fov / 2) * DEG_TO_RAD);

// looks from slightly off the Sun
const litSideAzimuth = ({ x, z }: Vector3): number => Math.atan2(-x, -z) + 0.75;

// the only body whose sky can be seen from a place on the ground
const HORIZON_BODY_ID = 'Earth';

const hasMoons = (planet: CelestialBody): boolean => BODIES.some((body) => body.parentId === planet.id);

interface SceneBody extends SpinningBody {
  readonly mesh: BodyMesh;
  readonly orbit?: OrbitLine;
  readonly ring?: PlanetRing;
  readonly label: LevelLabel;
  readonly surfaceMap?: SurfaceMap;
  // below 1 while the body is a neighbour of the one looked at closely
  shrink: number;
  // see SpinningBody.spinTimeMs, 0 unless the spin is slowed down
  spinLagMs: number;
  isShown: boolean;
  // follows isShown smoothly from 0 to 1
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
        parentTargetId: body.parentId,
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
          surfaceMap: createSurfaceMap(body.id, mesh.material.uniforms as Parameters<typeof createSurfaceMap>[1]),
          rotation: mesh.quaternion,
          spinTimeMs: 0,
          spinLagMs: 0,
          shrink: 1,
          isShown: !body.parentId,
          detail: body.parentId ? 0 : 1,
        },
      ];
    }),
  );
  const updateSunHalo = createSunHalo(scene);
  createStarField(scene);
  const skyMap = createSkyMap(scene);
  const horizon = createHorizon(scene);
  const updateAsteroidBelts = createAsteroidBelts(scene, scale.uniforms);
  const updateOortCloud = createOortCloud(scene, scale);
  const updateCometTail = createCometTail(scene);
  const distanceRings = createDistanceRings(scene, scale);
  const findClosestApproach = createClosestApproachFinder(TIME_RANGE.maxMs);

  const zones = new Map(ZONES.map((zone) => [zone.id, { zone, ...createZoneLabel(zone, scale) }]));

  const satellites = new Map(SATELLITES.map((satellite) => [satellite.id, createSatelliteScene(scene, scale, satellite)]));
  const sites = new Map(SITES.map((site) => [site.id, createSiteScene(scene, site, () => bodyRadius(site.parentId))]));
  const companions: ReadonlyMap<string, Companion> = new Map<string, Companion>([...satellites, ...sites]);

  // drawn last, in front of everything else
  const probes = new Map(PROBES.map((probe) => [probe.id, createProbeScene(scene, scale, probe)]));
  let shownProbe: ProbeScene | null = null;

  // the Sun is in the middle of a zone and of the way of a probe, a companion has its world there
  const findCenterState = (id: string): SceneBody =>
    findState(states, zones.has(id) || probes.has(id) ? SUN_ID : (companions.get(id)?.parentId ?? id));

  const bodyRadius = (id: string): number => {
    const { body, enlargementShare } = findState(states, id);
    return scale.bodyRadius(body, enlargementShare);
  };

  // an enlarged planet would swallow a probe that passes it
  function enlargementShareOf({ body, au }: BodyState): number {
    if (!shownProbe || body.id === SUN_ID) return 1;
    return scale.enlargementShareWithin(body, shownProbe.au.distanceTo(au) * MAX_PASSED_RADIUS);
  }

  const nearestPlanetDistance = ({ au }: ProbeScene): number =>
    Math.min(
      ...[...states.values()].filter(({ body }) => body.orbit.source === 'planet').map((planet) => planet.au.distanceTo(au)),
    );

  const closeUpRadii = (body: CelestialBody): number => {
    if (body.hasTail) return 60;
    return body.hasRings || body.parentId || hasMoons(body) ? 9 : 7;
  };

  // the closer the camera, the more bodies are shown
  function isWorthShowing(state: SceneBody, parent: SceneBody, minSeparation: number, frame: LevelFrame): boolean {
    // the distance to a moon itself would change all the time along its orbit
    const measured = state.body.parentId ? parent : state;
    const cameraDistance = measured.mesh.position.distanceTo(frame.camera.position);
    return state.mesh.position.distanceTo(parent.mesh.position) > viewHeightAt(cameraDistance, frame) * minSeparation;
  }

  // independent of the focus: a planet that looks big always has its moons
  function isMoonShown(state: SceneBody, planet: SceneBody, frame: LevelFrame): boolean {
    const tolerance = state.isShown ? KEEP_SHOWN_FACTOR : 1;
    const planetDistance = planet.mesh.position.distanceTo(frame.camera.position);
    return (
      viewHeightAt(planetDistance, frame) * tolerance < scale.distance(1) * MAX_MOON_VIEW_HEIGHT &&
      isWorthShowing(state, planet, MIN_MOON_SEPARATION * tolerance, frame)
    );
  }

  function isFocusCentered(frame: LevelFrame): boolean {
    const offset = findCenterState(frame.focusId).position.distanceTo(frame.origin);
    return offset < frame.cameraDistance * MAX_CENTERED_OFFSET;
  }

  // orbits disappear when they get tiny and when a single body is looked at from close by
  function orbitOpacity({ body, au }: SceneBody, focus: SceneBody, frame: LevelFrame): number {
    const { cameraDistance } = frame;
    const orbitSize = scale.distance(au.length());
    const ownOpacity = Math.min(1, Math.max(0, (cameraDistance / orbitSize) * 6 - 0.4));
    if (body === focus.body) return ownOpacity;
    const focusOrbitSize = scale.distance(focus.au.length() || 1);
    const { smoothstep } = MathUtils;
    const isAroundFocusedMoon = focus.body.parentId === body.id && frame.isTargetFocused;
    return (
      smoothstep(cameraDistance / focusOrbitSize, ORBITS_HIDDEN_DISTANCE, ORBITS_SHOWN_DISTANCE) *
      smoothstep(orbitSize / viewHeightAt(cameraDistance || 1, frame), ORBIT_HIDDEN_SIZE, ORBIT_SHOWN_SIZE) *
      (isAroundFocusedMoon ? 0.15 : 1)
    );
  }

  // what circles a planet shrinks together with it, distances included
  const shrinkAround = (planet: SceneBody): number => mix(1, planet.shrink, scale.enlargement);
  const placeNextToMesh = (target: Vector3, position: Vector3, planet: SceneBody): Vector3 =>
    target.copy(position).sub(planet.position).multiplyScalar(shrinkAround(planet)).add(planet.mesh.position);

  function updateSatellites(frame: LevelFrame): void {
    const sunPosition = findState(states, SUN_ID).position;
    for (const { satellite, position, update } of satellites.values()) {
      const planet = findState(states, satellite.parentId);
      const planetPosition = planet.mesh.position;
      const meshPosition = placeNextToMesh(new Vector3(), position, planet);
      const viewHeight = viewHeightAt(planetPosition.distanceTo(frame.camera.position), frame);
      const isLargeEnough =
        frame.markedTargetId === satellite.id ||
        meshPosition.distanceTo(planetPosition) > viewHeight * MIN_SATELLITE_SEPARATION;
      // behind other things it is lit from the front, at night it would be black in front of the dark Earth
      const toLight = frame.backgroundView
        ? frame.camera.position.clone().sub(meshPosition)
        : sunPosition.clone().sub(position);
      update(frame, {
        position: meshPosition,
        planetPosition,
        planetRadius: planet.mesh.scale.x,
        sunDirection: toLight.normalize(),
        // its place is not exact enough for the sky above a place on the ground
        isShown:
          (!frame.backgroundView || frame.backgroundView.target?.companionIds.includes(satellite.id) === true) &&
          isInOrbit(satellite, frame.timeMs) &&
          isLargeEnough &&
          frame.insideTargetId !== planet.body.id,
      });
    }
  }

  // before the scene is updated, so that the camera is where the site will be drawn
  function updateSitePositions(timeMs: number): void {
    const rotations = new Map<string, Quaternion>();
    for (const { parentId, updatePosition } of sites.values()) {
      const { body, position, spinLagMs } = findState(states, parentId);
      const { rotation: spin } = body;
      if (!spin || spin.source === 'locked') throw new Error(`The ground of ${parentId} has no known rotation`);
      const rotation = rotations.get(parentId) ?? rotationAt(parentId, spin, timeMs + spinLagMs);
      rotations.set(parentId, rotation);
      updatePosition(position, rotation);
    }
  }

  function updateSites(frame: LevelFrame): void {
    const sunPosition = findState(states, SUN_ID).position;
    for (const { parentId, site, position, update } of sites.values()) {
      const { mesh, position: worldPosition } = findState(states, parentId);
      const worldRadius = mesh.scale.x;
      const viewHeight = viewHeightAt(mesh.position.distanceTo(frame.camera.position), frame);
      const lamp: { value: number } = mesh.material.uniforms.lamp;
      const isWorldFocused = sites.get(frame.focusId)?.parentId === parentId;
      lamp.value = isWorldFocused ? LAMP_LIGHT * nearness(position.distanceTo(worldPosition), frame) : 0;
      update(frame, {
        worldPosition: mesh.position,
        worldRadius,
        sunDirection: sunPosition.clone().sub(position).normalize(),
        enlargement: scale.enlargement,
        isShown:
          frame.timeMs >= site.landingMs && worldRadius > viewHeight * MIN_WORLD_SIZE && frame.insideTargetId === null,
      });
    }
  }

  // from 0 a few radii away to 1 right at the ground
  const nearness = (worldRadius: number, frame: LevelFrame): number =>
    1 - MathUtils.smoothstep(frame.cameraDistance / worldRadius, 0.3, 1.5);

  // beside the planet, in the direction in which it really is
  function placeBesidePlanet(state: SceneBody, planet: SceneBody, frame: LevelFrame): void {
    const planetPosition = planet.mesh.position;
    const direction = state.position.clone().sub(planet.position);
    direction.projectOnPlane(frame.camera.position.clone().sub(planetPosition).normalize()).normalize();
    state.mesh.position.copy(planetPosition).addScaledVector(direction, planet.mesh.scale.x * BACKGROUND_MOON_DISTANCE);
  }

  function updateBody(state: SceneBody, frame: LevelFrame): void {
    const { body, position, mesh, orbit, ring } = state;
    const focusState = findCenterState(frame.focusId);
    const focus = focusState.body;
    const isInside = frame.insideTargetId === body.id;
    const planet = body.parentId ? findState(states, body.parentId) : undefined;

    const isNeighbour =
      frame.isTargetFocused &&
      isFocusCentered(frame) &&
      focus.id !== SUN_ID &&
      body !== focus &&
      body.id !== SUN_ID &&
      !body.parentId &&
      focus.parentId !== body.id;
    const easing = prefersReducedMotion ? 1 : Math.min(1, frame.deltaSeconds * 3);
    state.shrink += ((isNeighbour ? NEIGHBOUR_SHRINK : 1) - state.shrink) * easing;

    const shrink = shrinkAround(planet ?? state);
    const isBesidePlanet = planet !== undefined && frame.backgroundView?.target?.id === planet.body.id;
    if (isBesidePlanet) placeBesidePlanet(state, planet, frame);
    else if (planet) placeNextToMesh(mesh.position, position, planet);
    else mesh.position.copy(position).sub(frame.origin);
    state.isShown = !planet || isBesidePlanet || frame.markedTargetId === body.id || isMoonShown(state, planet, frame);
    state.detail += (Number(state.isShown) - state.detail) * easing;

    const radius = bodyRadius(body.id) * shrink * state.detail;
    mesh.scale.setScalar(radius);

    const uniforms = mesh.material.uniforms;
    const sunDirection: Vector3 = uniforms.sun.value;
    uniforms.crisp.value = Number(Boolean(frame.backgroundView?.target) && body.surface === 'rock');
    if (body.id === SUN_ID) sunDirection.set(0, 1, 0);
    else sunDirection.copy(position).negate().normalize();

    updateRotation(state, planet, frame);
    state.spinLagMs = state.spinTimeMs - frame.timeMs;

    if (ring) {
      const localSun = sunDirection.clone().applyQuaternion(mesh.quaternion.clone().invert());
      uniforms.ls.value.copy(localSun);
      ring.material.uniforms.ls.value.copy(localSun);
      ring.position.copy(mesh.position);
      ring.quaternion.copy(mesh.quaternion);
      ring.scale.setScalar(radius);
      ring.visible = !isInside;
    }

    if (orbit) {
      const baseOpacity = body.orbit.source === 'kepler' ? 0.5 : 0.85;
      orbit.update(frame.timeMs, baseOpacity * orbitOpacity(state, focusState, frame));
    }

    mesh.visible = state.detail > 0.01 && !isInside;
    const bodyDistance = mesh.position.distanceTo(frame.camera.position);
    if (mesh.visible) {
      refineWhenClose(mesh, bodyDistance);
      state.surfaceMap?.(radius / viewHeightAt(bodyDistance, frame), frame.deltaSeconds);
    }
    const isPlanetNamed = (): boolean =>
      body === focus ||
      body.id === SUN_ID ||
      // in the overview they would only pile up around the Sun
      frame.isShipFlying ||
      (frame.cameraDistance < MAX_LABEL_DISTANCE &&
        isWorthShowing(state, findState(states, SUN_ID), MIN_LABEL_SEPARATION, frame));
    state.label.isVisible = !isInside && (planet ? state.isShown : isPlanetNamed());
    state.label.radius = radius;
  }

  // moons, satellites and landing sites only while they are shown
  function findObstacles(): Obstacle[] {
    const bodies = [...states.values()].filter(({ isShown }) => isShown);
    const shownCompanions = [...companions].filter(([, { label }]) => label.isVisible);
    return [
      ...bodies.map(({ body, position }) => ({
        id: body.id, name: body.name, color: body.color, position, radius: bodyRadius(body.id),
      })),
      ...shownCompanions.map(([id, { label, position, radius }]) => ({
        id, name: label.text, color: label.color ?? '#fff', position, radius: radius(), grip: SATELLITE_GRIP,
        pursuitRange: SATELLITE_PURSUIT_RANGE,
      })),
    ];
  }

  return {
    id: 'solar-system',
    viewLabel: '3D-Ansicht des Sonnensystems',
    scene,
    targets: [...BODIES, ...SATELLITES, ...SITES, ...ZONES, ...PROBES],
    homeTargetId: SUN_ID,
    regions: REGIONS,
    homeRegionId: HOME_REGION_ID,
    maxDistance: 1200,
    hasSkyMap: true,
    scaleModes: ['Abstände 1:1', 'Alles 1:1'],
    timeline: {
      range: TIME_RANGE,
      rates: CALENDAR_RATES,
      initialRateIndex: INITIAL_RATE_INDEX,
      hasCalendar: true,
      describe: (timeMs) => ({ title: formatDate(timeMs), detail: formatWeekdayTime(timeMs) }),
      moments: HISTORIC_MOMENTS,
      note:
        'Positionen berechnet mit Astronomy Engine, Jahre 1600 bis 2399. Pluto, Ceres und Halley laufen auf vereinfachten festen Bahnen. Asteroiden, die Oortsche Wolke, das Band der Milchstraße und die Oberflächen von Sonne, Zwergplaneten, Halley und Jupitermonden sind illustrativ. Die Bahnen von ISS und Hubble stammen vom Dezember 2026: Wo sie gerade sind, stimmt nur in den Tagen rundherum.',
      findUpcomingMoments,
    },
    labels: [
      ...[...states.values(), ...companions.values(), ...zones.values(), ...probes.values()].map(({ label }) => label),
      ...distanceRings.labels,
      ...horizon.labels,
      ...skyMap.labels,
    ],
    flightSpace: {
      startTargetId: EARTH_ID,
      radius: FLIGHT_RADIUS,
      scaleMode: TRUE_SCALE_MODE,
      kmPerUnit: AU_KM,
      findObstacles,
    },

    rateIndexFor(id) {
      if (id === null || zones.has(id) || probes.has(id)) return INITIAL_RATE_INDEX;
      const { body } = findCenterState(id);
      const { rotation } = body.parentId ? findState(states, body.parentId).body : body;
      if (!rotation || rotation.source === 'locked') return INITIAL_RATE_INDEX;
      const periodDays = satellites.get(id)?.satellite.orbit.periodDays ?? rotation.periodDays;
      const maxSecondsPerSecond = (MAX_WATCHED_TURNS_PER_SECOND * periodDays * DAY_MS) / 1e3;
      const tooFastIndex = CALENDAR_RATES.findIndex(({ secondsPerSecond }) => secondsPerSecond > maxSecondsPerSecond);
      return Math.min(INITIAL_RATE_INDEX, tooFastIndex - 1);
    },
    galacticFrame: () => GALACTIC_FRAME,
    lightYearsAt: (radius) => DisplayScale.radiusAuAt(radius) / LIGHT_YEAR_AU,
    radiusAt: (lightYears) => scale.distance(lightYears * LIGHT_YEAR_AU),

    updatePositions(timeMs) {
      shownProbe?.updatePosition(timeMs);
      updateBodyPositions(states, timeMs, scale, enlargementShareOf);
      for (const { satellite, updatePosition } of satellites.values()) {
        updatePosition(timeMs, findState(states, satellite.parentId));
      }
      updateSitePositions(timeMs);
    },
    showProbe: (id) => void (shownProbe = id === null ? null : (probes.get(id) ?? null)),
    anchorOf(id, cameraDistance) {
      const probe = probes.get(id);
      if (probe) return probe.position;
      const companion = companions.get(id);
      const { position } = companion ?? findCenterState(id);
      const parentId = companion ? companion.parentId : findCenterState(id).body.parentId;
      if (!parentId) return position;
      // from further away the view would sway with the orbit
      const planetPosition = findState(states, parentId).position;
      const relativeDistance = cameraDistance / position.distanceTo(planetPosition);
      const planetShare = MathUtils.smoothstep(relativeDistance, MOON_CENTERED_DISTANCE, PLANET_CENTERED_DISTANCE);
      return position.clone().lerp(planetPosition, planetShare);
    },
    radiusOf(id) {
      if (probes.has(id)) return PROBE_RADIUS;
      const companion = companions.get(id);
      if (companion) return companion.radius();
      const zone = zones.get(id)?.zone;
      return zone ? scale.distance(zone.outerAu) * ZONE_CORE_SHARE : bodyRadius(id);
    },
    rotationOf(id) {
      const companion = companions.get(id);
      if (companion) return companion.rotation;
      if (zones.has(id) || probes.has(id)) return null;
      const { body, rotation } = findState(states, id);
      return body.rotation ? rotation : null;
    },
    turningViewOf(id, cameraDistance) {
      const companion = companions.get(id);
      if (!companion) return null;
      const centerDistance = companion.position.distanceTo(findCenterState(id).position);
      return cameraDistance < centerDistance * TURNING_VIEW_DISTANCE ? companion.rotation : null;
    },
    // from the Moon to the Earth, from a planet to the Sun
    firstLookFrom(id) {
      const { body, au } = findCenterState(id);
      const direction = findState(states, body.parentId ?? SUN_ID).au.clone().sub(au).normalize();
      const { rotation } = companions.get(id)!;
      direction.applyQuaternion(rotation.clone().invert());
      direction.y = Math.max(MIN_FIRST_LOOK_HEIGHT, direction.y);
      return direction.normalize();
    },
    horizonOf(id, place, timeMs) {
      if (id === HORIZON_BODY_ID) return horizonFrame(place, timeMs);
      return sites.get(id)?.rotation ?? null;
    },

    closeUpPose(id, { azimuth, isNarrow, widthShare }) {
      const zone = zones.get(id)?.zone;
      if (zone) {
        const distance = (scale.distance(zone.outerAu) * ZONE_VIEW_RADII) / widthShare;
        return { distance, polarAngle: OVERVIEW_POLAR_ANGLE, azimuth };
      }
      const probe = probes.get(id);
      if (probe) {
        const distance = (nearestPlanetDistance(probe) * PROBE_VIEW_DISTANCE) / widthShare;
        return { distance, polarAngle: OVERVIEW_POLAR_ANGLE, azimuth: litSideAzimuth(probe.position) };
      }
      const companion = companions.get(id);
      if (companion) {
        const { radii, ...angles } = companion.pose;
        return { distance: (companion.radius() * radii) / widthShare, ...angles };
      }
      const { body, position } = findState(states, id);
      const radius = bodyRadius(id);
      // from higher up a planet hides its moons less, a narrow screen needs more distance to fit them in
      const polarAngle = hasMoons(body) ? 1.05 : 1.28;
      const narrowFactor = hasMoons(body) ? 1.9 : 1.35;
      if (id === SUN_ID) return { distance: radius * 7, polarAngle, azimuth };
      return {
        distance: radius * closeUpRadii(body) * (isNarrow ? narrowFactor : 1),
        polarAngle,
        azimuth: litSideAzimuth(position),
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
      // the real belts are far too faint to be seen from the ground
      updateAsteroidBelts(frame.timeMs, !frame.horizon, frame.isTargetFocused ? frame.focusId : null);
      const isOortCloudShown = updateOortCloud(frame);
      for (const [id, { update }] of zones) update(frame, id !== OORT_CLOUD_ID || isOortCloudShown);
      const up = frame.horizon && new Vector3(0, 1, 0).applyQuaternion(frame.horizon);
      for (const state of states.values()) {
        updateBody(state, frame);
        if (up && state.mesh.position.dot(up) < 0) state.label.isVisible = false;
      }
      updateSatellites(frame);
      updateSites(frame);
      const sunDirection = findState(states, SUN_ID).mesh.position.clone().normalize();
      horizon.update(frame.horizon, sunDirection, findCenterState(frame.focusId).body.id);
      skyMap.update(frame.isSkyMapShown && frame.insideTargetId !== null, up);

      const sun = findState(states, SUN_ID);
      const sunDistance = sun.mesh.position.distanceTo(frame.camera.position);
      updateSunHalo(sun.mesh.position, Math.max(bodyRadius(SUN_ID) * 4.6, sunDistance * 0.035));
      for (const { body, mesh, position, au } of states.values()) {
        if (!body.hasTail) continue;
        updateCometTail({ head: mesh.position, position, distanceAu: au.length(), logAmount: scale.logAmount });
      }
      distanceRings.update(frame.origin, frame.cameraDistance);
      const surroundings = { earth: findState(states, EARTH_ID).position, sun: sun.position };
      for (const probe of probes.values()) probe.update(frame, probe === shownProbe ? surroundings : null);
    },

    moodOf: (id) => moodFor(id === null || zones.has(id) || probes.has(id) ? null : findCenterState(id).body),
    factsOf(id, timeMs) {
      const probe = probes.get(id);
      if (probe) return describeProbe(probe.probe.path, findState(states, EARTH_ID).au, timeMs);
      const satellite = satellites.get(id)?.satellite;
      if (satellite) return describeSatellite(satellite, timeMs);
      const site = sites.get(id)?.site;
      if (site) return describeSite(site, timeMs);
      return [...(zones.get(id)?.zone.facts ?? describeBody(states, id, timeMs))];
    },
    shortcutOf(id, timeMs) {
      const satellite = satellites.get(id)?.satellite;
      if (satellite) return launchShortcut(satellite, timeMs);
      const site = sites.get(id)?.site;
      return site ? landingShortcut(site, timeMs) : findClosestApproach(findCenterState(id).body, timeMs);
    },
  };
}
