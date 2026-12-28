import { Color, Line, LinearSRGBColorSpace, MathUtils, Matrix4, Quaternion, Vector3, type Scene } from 'three';
import type { LevelFrame, LevelLabel } from '../../../engine/level';
import { addObject, createGeometry, createMaterial, GLOW_OPTIONS } from '../../../engine/materials';
import { DAY_MS, DEG_TO_RAD } from '../../../engine/math';
import { prefersReducedMotion } from '../../../engine/motion';
import { placeAroundParent, type BodyState } from '../body-state';
import { SATELLITE_EPOCH_MS, type Satellite, type SatelliteOrbit } from '../data/satellites';
import type { DisplayScale } from '../display-scale';
import { AU_KM, toEcliptic } from '../ephemeris';
import fragmentShader from '../shaders/orbit.frag.glsl?raw';
import vertexShader from '../shaders/satellite-orbit.vert.glsl?raw';
import type { Companion } from './companion';
import { createSatelliteModel } from './satellite-model';

const SEGMENTS = 256;
const ORBIT_OPACITY = 0.6;
// faster circling would only flicker, so it is slowed down to this
const MAX_TURNS_PER_SECOND = 0.25;
// camera distances to the satellite, in radii of its orbit, between which the line of the orbit appears
const ORBIT_HIDDEN_DISTANCE = 0.5;
const ORBIT_SHOWN_DISTANCE = 1.5;

export interface SatelliteView {
  // of the satellite and its planet, relative to the camera target
  readonly position: Vector3;
  readonly planetPosition: Vector3;
  readonly sunDirection: Vector3;
  readonly isShown: boolean;
}

// its x axis points to the right and -z along the flight
export interface SatelliteScene extends Companion {
  readonly satellite: Satellite;
  updatePosition(timeMs: number, planet: BodyState): void;
  update(frame: LevelFrame, view: SatelliteView): void;
}

// directions to the ascending node and a quarter of an orbit further on
function orbitAxes(orbit: SatelliteOrbit, days: number): { node: Vector3; ahead: Vector3 } {
  const node = (orbit.ascendingNodeDeg + orbit.nodeDegPerDay * days) * DEG_TO_RAD;
  const inclination = orbit.inclinationDeg * DEG_TO_RAD;
  return {
    node: toEcliptic({ x: Math.cos(node), y: Math.sin(node), z: 0 }),
    ahead: toEcliptic({
      x: -Math.sin(node) * Math.cos(inclination),
      y: Math.cos(node) * Math.cos(inclination),
      z: Math.sin(inclination),
    }),
  };
}

// a satellite with its orbit and name
export function createSatelliteScene(scene: Scene, scale: DisplayScale, satellite: Satellite): SatelliteScene {
  const { orbit } = satellite;
  const model = createSatelliteModel(scene, satellite.model);
  const position = new Vector3();
  const rotation = new Quaternion();
  let enlargementShare = 1;
  // in turns, only differs from 0 while the satellite is slowed down
  let phaseLag = 0;
  // follows the visibility smoothly from 0 to 1
  let detail = 0;

  const uniforms = {
    ph: { value: 0 },
    al: { value: 0 },
    col: { value: new Color().setStyle(satellite.color, LinearSRGBColorSpace) },
    radius: { value: 1 },
    center: { value: new Vector3() },
    node: { value: new Vector3() },
    ahead: { value: new Vector3() },
  };
  const phases = Array.from({ length: SEGMENTS + 1 }, (_, i) => i / SEGMENTS);
  const line = addObject(
    scene,
    new Line(
      // the shader only needs the phases, but three.js counts the positions
      createGeometry({ position: [phases.flatMap(() => [0, 0, 0]), 3], f: [phases, 1] }),
      createMaterial(vertexShader, fragmentShader, { F: scale.uniforms.F, ...uniforms }, GLOW_OPTIONS),
    ),
  );

  const label: LevelLabel = {
    text: satellite.name,
    width: satellite.name.length * 7.5 + 16,
    targetId: satellite.id,
    parentTargetId: satellite.parentId,
    color: satellite.color,
    position: new Vector3(),
    radius: 0,
    isVisible: false,
  };

  const radius = (): number => scale.bodyRadius(satellite, enlargementShare);

  function slowDown({ timeRate, deltaSeconds }: LevelFrame): void {
    const turnsPerSecond = (timeRate * 1e3) / DAY_MS / orbit.periodDays;
    const excess = Math.abs(turnsPerSecond) - MAX_TURNS_PER_SECOND;
    phaseLag = excess > 0 ? (phaseLag - Math.sign(turnsPerSecond) * excess * deltaSeconds) % 1 : 0;
  }

  return {
    satellite,
    parentId: satellite.parentId,
    label,
    position,
    rotation,
    // above and behind it
    pose: { radii: 6, polarAngle: 1.15, azimuth: 0.6 },
    radius,
    updatePosition(timeMs, planet) {
      const days = (timeMs - SATELLITE_EPOCH_MS) / DAY_MS;
      const { node, ahead } = orbitAxes(orbit, days);
      const phase = MathUtils.euclideanModulo(orbit.argumentDeg / 360 + days / orbit.periodDays + phaseLag, 1);
      uniforms.ph.value = phase;
      uniforms.node.value.copy(node);
      uniforms.ahead.value.copy(ahead);
      const angle = phase * 2 * Math.PI;
      const up = node.clone().multiplyScalar(Math.cos(angle)).addScaledVector(ahead, Math.sin(angle));
      const backward = node.clone().multiplyScalar(Math.sin(angle)).addScaledVector(ahead, -Math.cos(angle));
      const right = new Vector3().crossVectors(up, backward);
      rotation.setFromRotationMatrix(new Matrix4().makeBasis(right, up, backward));
      enlargementShare = planet.enlargementShare;
      placeAroundParent(position, up.multiplyScalar(orbit.radiusKm / AU_KM), satellite.moonDistance, planet, scale);
    },
    update(frame, view) {
      slowDown(frame);
      const easing = prefersReducedMotion ? 1 : Math.min(1, frame.deltaSeconds * 3);
      detail += (Number(view.isShown) - detail) * easing;
      const isInside = frame.insideTargetId === satellite.id;
      const isDrawn = detail > 0.01 && !isInside;
      const shownRadius = radius() * detail;

      label.position.copy(view.position);
      label.radius = shownRadius;
      label.isVisible = view.isShown && !isInside;
      const pose = {
        position: view.position,
        unitsPerMetre: shownRadius / (satellite.radiusKm * 1e3),
        rotation,
        sunDirection: view.sunDirection,
      };
      model.update(isDrawn ? pose : null);

      const orbitRadius = view.position.distanceTo(view.planetPosition);
      const cameraDistance = view.position.distanceTo(frame.camera.position) / orbitRadius;
      const closeness = MathUtils.smoothstep(cameraDistance, ORBIT_HIDDEN_DISTANCE, ORBIT_SHOWN_DISTANCE);
      // right next to the focused satellite its own line would run through it
      const isFocused = frame.isTargetFocused && frame.focusId === satellite.id;
      uniforms.al.value = ORBIT_OPACITY * detail * (isFocused ? closeness : 1);
      uniforms.radius.value = orbitRadius;
      uniforms.center.value.copy(view.planetPosition);
      line.visible = isDrawn && uniforms.al.value > 0.005;
    },
  };
}
