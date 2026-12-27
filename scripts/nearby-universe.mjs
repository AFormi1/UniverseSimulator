// Turns the redshifts of nearby galaxies into places and works out where gravity pulls between them.
// Positions are megaparsecs from the Sun in galactic axes, see catalog-tools.mjs.
import { fromGalactic } from './catalog-tools.mjs';

const DEG_TO_RAD = Math.PI / 180;
const LIGHT_SPEED = 299792.458;
// km/s per megaparsec, fits the distances of Cosmicflows-4
const HUBBLE_CONSTANT = 75;
// speed of the Sun against the cosmic microwave background and its direction
const SUN_SPEED = 369.8;
const SUN_DIRECTION = fromGalactic(264.02, 48.25, 1);
// how much a galaxy group typically moves on its own, in km/s
const OWN_MOTION = 300;
const MIN_DISTANCE_ERROR = 0.05;
// absolute K magnitude of a typical large galaxy
const TYPICAL_MAGNITUDE = -24.17;
const FAINTEST_MAGNITUDE = 11.75;
const DENSITY_RADIUS = 4;
// more cells than any grid has to each side
const CELL_OFFSET = 2 ** 14;

export const subtract = (a, b) => a.map((value, axis) => value - b[axis]);
export const length = (vector) => Math.hypot(...vector);
const dot = (a, b) => a.reduce((sum, value, axis) => sum + value * b[axis], 0);
export const unit = (vector) => vector.map((value) => value / length(vector));
export const megaparsecsAt = (longitudeDeg, latitudeDeg, distance) =>
  unit(fromGalactic(longitudeDeg, latitudeDeg, 1)).map((value) => value * distance);

// comoving distance in megaparsecs, good enough up to a redshift of about 0.3
export const distanceAt = (redshift) => (LIGHT_SPEED / HUBBLE_CONSTANT) * (redshift - 0.225 * redshift ** 2);

// always the same numbers, so that a new run gives the same file
export function createRandom(seed) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

// finds what is close without comparing everything with everything
export function createGrid(points, cellSize) {
  const cells = new Map();
  const keyOf = ([x, y, z]) => ((x + CELL_OFFSET) * 2 * CELL_OFFSET + y + CELL_OFFSET) * 2 * CELL_OFFSET + z + CELL_OFFSET;
  const cellOf = (point) => point.map((value) => Math.floor(value / cellSize));
  points.forEach((point, index) => {
    const key = keyOf(cellOf(point));
    if (cells.has(key)) cells.get(key).push(index);
    else cells.set(key, [index]);
  });
  return function* near(point) {
    const [x, y, z] = cellOf(point);
    for (let i = x - 1; i <= x + 1; i++)
      for (let j = y - 1; j <= y + 1; j++)
        for (let k = z - 1; k <= z + 1; k++) yield* cells.get(keyOf([i, j, k])) ?? [];
  };
}

// luminosity of the faintest galaxy the survey sees at a distance, in units of a typical large galaxy
const faintestLuminosity = (distance) =>
  10 ** (0.4 * (TYPICAL_MAGNITUDE - (FAINTEST_MAGNITUDE - 25 - 5 * Math.log10(distance))));

// how sparse the survey gets with distance, 1 for nearby galaxies
const sparseness = (distance) => Math.min(4, Math.exp(faintestLuminosity(distance) / 3));

// Friends of friends: galaxies close to each other in the sky and in velocity belong to one group.
function findGroups(directions, velocities) {
  const parents = directions.map((_, index) => index);
  const rootOf = (index) => {
    while (parents[index] !== index) index = parents[index] = parents[parents[index]];
    return index;
  };
  const maxAngle = 0.06;
  const near = createGrid(directions, maxAngle);
  directions.forEach((direction, index) => {
    for (const other of near(direction)) {
      if (other <= index) continue;
      const velocity = Math.max(300, (velocities[index] + velocities[other]) / 2);
      const scale = sparseness(velocity / HUBBLE_CONSTANT);
      if (Math.abs(velocities[index] - velocities[other]) > 300 * Math.sqrt(scale)) continue;
      const separation = length(subtract(direction, directions[other]));
      if (separation < maxAngle && (separation * velocity) / HUBBLE_CONSTANT < 0.4 * scale) {
        parents[rootOf(other)] = rootOf(index);
      }
    }
  });
  const groups = new Map();
  directions.forEach((_, index) => {
    const root = rootOf(index);
    if (groups.has(root)) groups.get(root).push(index);
    else groups.set(root, [index]);
  });
  return [...groups.values()];
}

// measured distances of the groups of Cosmicflows-4 by the direction of their galaxies
function createDistanceFinder(measuredGalaxies, measuredGroups) {
  const distances = new Map(
    measuredGroups.map(([id, modulus, modulusError, velocity]) => {
      const distance = 10 ** (modulus / 5 - 5) / (1 + Math.max(0, velocity) / LIGHT_SPEED);
      return [id, { distance, error: distance * Math.max(MIN_DISTANCE_ERROR, 0.4605 * modulusError) }];
    }),
  );
  const directions = measuredGalaxies.map(([, longitude, latitude]) => megaparsecsAt(longitude, latitude, 1));
  const maxSeparation = 0.01 * DEG_TO_RAD;
  const near = createGrid(directions, maxSeparation);
  return (direction) => {
    for (const index of near(direction)) {
      if (length(subtract(direction, directions[index])) < maxSeparation) return distances.get(measuredGalaxies[index][0]);
    }
    return undefined;
  };
}

// Redshifts alone would stretch every cluster into a finger that points at us, so the galaxies of a group share one
// distance: from its mean redshift and, where there are any, from measured distances.
export function placeGalaxies(surveyGalaxies, measuredGalaxies, measuredGroups) {
  const random = createRandom(1);
  const findDistance = createDistanceFinder(measuredGalaxies, measuredGroups);
  const directions = surveyGalaxies.map(([longitude, latitude]) => megaparsecsAt(longitude, latitude, 1));
  const velocities = surveyGalaxies.map(([, , , velocity], index) =>
    velocity + SUN_SPEED * dot(directions[index], SUN_DIRECTION) / length(SUN_DIRECTION));

  const placed = [];
  for (const members of findGroups(directions, velocities)) {
    const redshift = members.reduce((sum, index) => sum + velocities[index], 0) / members.length / LIGHT_SPEED;
    // once for each galaxy, so that the group most of them belong to counts most
    const measured = members.map((index) => findDistance(directions[index])).filter(Boolean);
    const estimates = [
      { distance: distanceAt(redshift), error: OWN_MOTION / HUBBLE_CONSTANT },
      ...measured,
    ];
    const weightSum = estimates.reduce((sum, { error }) => sum + error ** -2, 0);
    const distance = estimates.reduce((sum, estimate) => sum + estimate.distance * estimate.error ** -2, 0) / weightSum;
    if (!(distance > 0)) continue;

    const center = unit(members.reduce((sum, index) => sum.map((value, axis) => value + directions[index][axis]), [0, 0, 0]));
    const spread = Math.sqrt(
      members.reduce((sum, index) => sum + length(subtract(directions[index], center)) ** 2, 0) / members.length / 2,
    );
    for (const index of members) {
      // a group is about as deep as it is wide
      const depth = members.length > 2 ? (random() + random() + random() - 1.5) * 2 * spread * distance : 0;
      const ownDistance = Math.max(0.1, distance + depth);
      const magnitude = surveyGalaxies[index][2] - 25 - 5 * Math.log10(distance);
      const luminosity = 10 ** (0.4 * (TYPICAL_MAGNITUDE - magnitude));
      placed.push({
        position: directions[index].map((value) => value * ownDistance),
        distance: ownDistance,
        luminosity,
        // stands for the fainter galaxies around it that the survey misses
        mass: Math.min(luminosity, 10) * Math.min(20, Math.exp(faintestLuminosity(distance))),
        memberCount: members.length,
      });
    }
  }
  return placed;
}

// mass around each galaxy
export function measureDensities(galaxies) {
  const near = createGrid(galaxies.map(({ position }) => position), DENSITY_RADIUS);
  return galaxies.map(({ position }) => {
    let mass = 0;
    for (const index of near(position)) {
      const separation = length(subtract(position, galaxies[index].position));
      if (separation < DENSITY_RADIUS) mass += galaxies[index].mass * (1 - separation / DENSITY_RADIUS);
    }
    return mass;
  });
}

// Lines along the pull of all galaxies together, from evenly spread starting points inside a sphere to where they meet.
export function traceFlow(galaxies, { center, radius, lineCount, stepCount, stepLength, smoothing }) {
  const random = createRandom(2);
  // the pull of single galaxies does not matter, cells of some megaparsecs are enough and much faster
  const cellSize = 6;
  const cells = new Map();
  for (const { position, mass } of galaxies) {
    const key = position.map((value) => Math.round(value / cellSize)).join();
    const cell = cells.get(key) ?? { mass: 0, moment: [0, 0, 0] };
    cell.mass += mass;
    cell.moment = cell.moment.map((value, axis) => value + position[axis] * mass);
    cells.set(key, cell);
  }
  const masses = [...cells.values()].map(({ mass, moment }) => [...moment.map((value) => value / mass), mass]);

  const pullAt = (x, y, z) => {
    let pullX = 0;
    let pullY = 0;
    let pullZ = 0;
    for (const [massX, massY, massZ, mass] of masses) {
      const dx = massX - x;
      const dy = massY - y;
      const dz = massZ - z;
      const weight = mass * (dx * dx + dy * dy + dz * dz + smoothing * smoothing) ** -1.5;
      pullX += dx * weight;
      pullY += dy * weight;
      pullZ += dz * weight;
    }
    return [pullX, pullY, pullZ];
  };

  const lines = [];
  while (lines.length < lineCount) {
    const offset = [0, 0, 0].map(() => (random() * 2 - 1) * radius);
    if (length(offset) > radius) continue;
    let position = center.map((value, axis) => value + offset[axis]);
    const line = [position];
    let previous = null;
    for (let step = 0; step < stepCount; step++) {
      const direction = unit(pullAt(...position));
      // it turns back where it has arrived
      if (previous && dot(previous, direction) < 0) break;
      position = position.map((value, axis) => value + direction[axis] * stepLength);
      line.push(position);
      previous = direction;
    }
    lines.push(line);
  }
  return lines;
}
