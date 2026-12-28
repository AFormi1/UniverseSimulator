import { DataTexture, LinearFilter, MathUtils, RGBAFormat } from 'three';
import { DEG_TO_RAD } from '../../engine/math';
import { azimuthOf, UNITS_PER_KILOPARSEC } from './coordinates';
import { SPIRAL_ARMS, type SpiralArm } from './data/spiral-arms';

const MAP_SIZE = 768;
// the map covers this distance from the centre in each direction
export const MAP_RADIUS = 62;
const AZIMUTH_STEPS = 2048;
// typical pitch of the arms, used where nothing has been measured
const GUESSED_PITCH = 11;
const ARM_FADE_DEGREES = 30;
// dust lanes lie along the inner edge of an arm
const DUST_OFFSET = 0.9;
// how much the turning galaxy has sheared its clouds into streaks
const SHEAR = 2.6;

export interface GalaxyMap {
  readonly texture: DataTexture;
  // surface densities from 0 to 1
  at(x: number, z: number): { old: number; young: number; dust: number };
}

interface ArmCrossing {
  readonly radius: number;
  readonly strength: number;
}

// in scene units
export function armRadius(arm: SpiralArm, azimuthDeg: number): number {
  const measuredAzimuth = MathUtils.clamp(azimuthDeg, ...arm.measured);
  const pitch = arm.pitches[measuredAzimuth < arm.kinkAzimuth ? 0 : 1];
  const logRadius =
    -(measuredAzimuth - arm.kinkAzimuth) * DEG_TO_RAD * Math.tan(pitch * DEG_TO_RAD) -
    (azimuthDeg - measuredAzimuth) * DEG_TO_RAD * Math.tan(GUESSED_PITCH * DEG_TO_RAD);
  return arm.kinkRadius * UNITS_PER_KILOPARSEC * Math.exp(logRadius);
}

// the radii at which each direction from the centre meets the arms
function createArmCrossings(): ArmCrossing[][] {
  return Array.from({ length: AZIMUTH_STEPS }, (_, step) => {
    const crossings: ArmCrossing[] = [];
    const azimuth = (step / AZIMUTH_STEPS) * 360;
    for (const arm of SPIRAL_ARMS) {
      const [from, to] = arm.drawn;
      for (let turned = azimuth - 360; turned <= to; turned += 360) {
        if (turned < from) continue;
        const endDistance = Math.min(turned - from, to - turned);
        const strength = arm.strength * MathUtils.smoothstep(endDistance, 0, ARM_FADE_DEGREES);
        crossings.push({ radius: armRadius(arm, turned), strength });
      }
    }
    return crossings;
  });
}

function hash(x: number, y: number): number {
  let value = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  value = Math.imul(value ^ (value >>> 13), 1274126177);
  return ((value ^ (value >>> 16)) >>> 0) / 4294967296;
}

function valueNoise(x: number, y: number): number {
  const left = Math.floor(x);
  const top = Math.floor(y);
  const u = MathUtils.smoothstep(x - left, 0, 1);
  const v = MathUtils.smoothstep(y - top, 0, 1);
  const upper = MathUtils.lerp(hash(left, top), hash(left + 1, top), u);
  const lower = MathUtils.lerp(hash(left, top + 1), hash(left + 1, top + 1), u);
  return MathUtils.lerp(upper, lower, v);
}

function fractalNoise(x: number, y: number, octaves: number): number {
  let sum = 0;
  let amplitude = 0.5;
  for (let octave = 0; octave < octaves; octave++) {
    sum += amplitude * valueNoise(x, y);
    x = x * 2.03 + 17.1;
    y = y * 2.03 + 31.7;
    amplitude /= 2;
  }
  return sum / (1 - 2 * amplitude);
}

function densitiesAt(x: number, z: number, crossings: readonly ArmCrossing[]): [old: number, young: number, dust: number] {
  const { smoothstep } = MathUtils;
  const radius = Math.hypot(x, z);
  if (radius > MAP_RADIUS - 1) return [0, 0, 0];
  const armWidth = 1.05 + radius * 0.022;
  let arms = 0;
  let lanes = 0;
  for (const crossing of crossings) {
    const offset = (radius - crossing.radius) / armWidth;
    const laneOffset = (radius - crossing.radius + DUST_OFFSET) / (armWidth * 0.62);
    arms += crossing.strength * Math.exp(-offset * offset);
    lanes += crossing.strength * Math.exp(-laneOffset * laneOffset);
  }

  const turn = SHEAR * Math.log(radius + 1);
  const shearedX = x * Math.cos(turn) - z * Math.sin(turn);
  const shearedZ = x * Math.sin(turn) + z * Math.cos(turn);
  const clumps = fractalNoise(shearedX * 0.42, shearedZ * 0.42, 5);
  // thin ridges where the noise crosses its middle
  const filaments = 1 - Math.abs(2 * fractalNoise(shearedX * 0.3 + 50, shearedZ * 0.3 + 50, 5) - 1) * 3.2;

  const outerFade = 1 - smoothstep(radius, 42, 60);
  // few young stars and little gas where the bar has swept the disc
  const innerFade = smoothstep(radius, 7, 14);
  const old = Math.exp(-radius / 10) * (0.8 + 0.4 * clumps) * outerFade + arms * 0.05 * outerFade * innerFade;
  const young =
    (arms + 0.1) * smoothstep(clumps, 0.28, 0.75) * innerFade * outerFade * Math.exp(-Math.max(0, radius - 16) / 26);
  const dust =
    (lanes * 0.75 + arms * 0.2 + 0.16) *
    (0.25 + Math.max(0, filaments)) *
    (0.35 + 0.65 * innerFade) *
    outerFade *
    Math.exp(-Math.max(0, radius - 14) / 17);
  return [Math.min(1, old), Math.min(1, young), Math.min(1, dust)];
}

// How bright and dusty the disc is, seen from above. The arms follow the measurements, the clouds in them are made up.
export function createGalaxyMap(): GalaxyMap {
  const crossings = createArmCrossings();
  const texels = new Uint8Array(MAP_SIZE * MAP_SIZE * 4);
  const unitsPerTexel = (2 * MAP_RADIUS) / MAP_SIZE;
  for (let row = 0; row < MAP_SIZE; row++) {
    for (let column = 0; column < MAP_SIZE; column++) {
      const x = (column + 0.5) * unitsPerTexel - MAP_RADIUS;
      const z = (row + 0.5) * unitsPerTexel - MAP_RADIUS;
      const turn = azimuthOf(x, z) / (2 * Math.PI);
      const step = Math.floor((turn < 0 ? turn + 1 : turn) * AZIMUTH_STEPS) % AZIMUTH_STEPS;
      const densities = densitiesAt(x, z, crossings[step]);
      const index = (row * MAP_SIZE + column) * 4;
      // the square root leaves more steps for the faint outskirts, the shader squares it again
      densities.forEach((density, channel) => {
        texels[index + channel] = Math.round(Math.sqrt(density) * 255);
      });
    }
  }

  const texture = new DataTexture(texels, MAP_SIZE, MAP_SIZE, RGBAFormat);
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.needsUpdate = true;

  return {
    texture,
    at(x, z) {
      const column = MathUtils.clamp(Math.floor((x + MAP_RADIUS) / unitsPerTexel), 0, MAP_SIZE - 1);
      const row = MathUtils.clamp(Math.floor((z + MAP_RADIUS) / unitsPerTexel), 0, MAP_SIZE - 1);
      const index = (row * MAP_SIZE + column) * 4;
      const densityOf = (channel: number): number => (texels[index + channel] / 255) ** 2;
      return { old: densityOf(0), young: densityOf(1), dust: densityOf(2) };
    },
  };
}
