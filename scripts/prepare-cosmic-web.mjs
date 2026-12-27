// Downloads the galaxies of the Sloan Digital Sky Survey and writes the extract for the cosmic web.
// Only needed when the selection changes: node scripts/prepare-cosmic-web.mjs
import { LIGHT_YEARS_PER_PARSEC, toByte, writeBinary, writePosition } from './catalog-tools.mjs';
import { createGrid, createRandom, distanceAt, length, subtract, unit } from './nearby-universe.mjs';
import { directionAt, downloadSurvey, fillGaps, thinOut } from './sdss.mjs';

const MIN_REDSHIFT = 0.01;
const MAX_REDSHIFT = 0.25;
const DOWNLOAD_COUNT = 12;
// how many galaxies the app gets
const MEASURED_COUNT = 170000;
const FILLED_COUNT = 130000;
// also in src/levels/cosmos/objects/cosmic-web.ts
const LIGHT_YEARS_PER_STEP = 100000;
// in megaparsecs
const DENSITY_RADIUS = 8;
const SHELL_WIDTH = 25;
// galaxies this close belong to one group, across and along the line of sight; the second is about 500 km/s
const GROUP_WIDTH = 0.9;
const GROUP_DEPTH = 7;
// a patch of the sky with fewer galaxies counts as not surveyed
const MIN_PATCH_GALAXIES = 15;

function findGroups(positions) {
  const parents = positions.map((_, index) => index);
  const rootOf = (index) => {
    while (parents[index] !== index) index = parents[index] = parents[parents[index]];
    return index;
  };
  const near = createGrid(positions, GROUP_DEPTH);
  const distances = positions.map(length);
  positions.forEach((position, index) => {
    for (const other of near(position)) {
      if (other <= index) continue;
      const depth = Math.abs(distances[index] - distances[other]);
      if (depth > GROUP_DEPTH) continue;
      const width = Math.sqrt(Math.max(0, length(subtract(position, positions[other])) ** 2 - depth ** 2));
      if (width < GROUP_WIDTH) parents[rootOf(other)] = rootOf(index);
    }
  });
  return Map.groupBy(positions.keys(), rootOf).values();
}

// their own motion stretches groups along the line of sight, so they are made about as deep as they are wide
function compressGroups(positions) {
  const random = createRandom(3);
  const compressed = [...positions];
  for (const members of findGroups(positions)) {
    if (members.length < 3) continue;
    const distance = members.reduce((sum, index) => sum + length(positions[index]), 0) / members.length;
    const directions = members.map((index) => unit(positions[index]));
    const center = unit(directions.reduce((sum, direction) => sum.map((value, axis) => value + direction[axis]), [0, 0, 0]));
    const spread = Math.sqrt(
      directions.reduce((sum, direction) => sum + length(subtract(direction, center)) ** 2, 0) / members.length / 2,
    );
    members.forEach((index, i) => {
      const ownDistance = distance * (1 + (random() + random() + random() - 1.5) * 2 * spread);
      compressed[index] = directions[i].map((value) => value * ownDistance);
    });
  }
  return compressed;
}

const shellOf = (position) => Math.floor(length(position) / SHELL_WIDTH);

// the survey sees fewer galaxies the further away they are, this evens it out
function countPerVolume(positions) {
  const counts = [];
  for (const position of positions) counts[shellOf(position)] = (counts[shellOf(position)] ?? 0) + 1;
  return counts.map((count, shell) => count / ((shell + 1) ** 3 - shell ** 3));
}

// galaxies around each one, compared with the average at its distance
function measureCrowding(positions) {
  const near = createGrid(positions, DENSITY_RADIUS);
  const perVolume = countPerVolume(positions);
  const counts = positions.map((position) => {
    let count = 0;
    for (const index of near(position)) if (length(subtract(position, positions[index])) < DENSITY_RADIUS) count++;
    return count;
  });
  const sums = [];
  positions.forEach((position, index) => (sums[shellOf(position)] = (sums[shellOf(position)] ?? 0) + counts[index]));
  return positions.map((position, index) => {
    const shell = shellOf(position);
    const shellCount = perVolume[shell] * ((shell + 1) ** 3 - shell ** 3);
    return counts[index] / (sums[shell] / shellCount);
  });
}

// Int16 positions of all galaxies, then a byte for each one's crowding
function encode(galaxies) {
  const bytes = Buffer.alloc(galaxies.length * 7);
  galaxies.forEach(({ position, crowding }, index) => {
    writePosition(bytes, index * 6, position, LIGHT_YEARS_PER_STEP);
    // from a tenth of the average to ten times as much
    bytes[galaxies.length * 6 + index] = toByte((Math.log10(crowding) + 1) / 2);
  });
  return bytes;
}

const redshiftStep = (MAX_REDSHIFT - MIN_REDSHIFT) / DOWNLOAD_COUNT;
const survey = await downloadSurvey(
  "class='GALAXY' AND legacyPrimary=1",
  Array.from({ length: DOWNLOAD_COUNT + 1 }, (_, index) => MIN_REDSHIFT + index * redshiftStep),
);
if (survey.length < 600000) throw new Error(`Only ${survey.length} galaxies`);
const positions = compressGroups(
  survey.map(([rightAscension, declination, redshift]) =>
    directionAt(rightAscension, declination).map((value) => value * distanceAt(redshift)),
  ),
);
const crowdings = measureCrowding(positions);
const perVolume = countPerVolume(positions);
const all = positions.map((position, index) => ({ position, crowding: crowdings[index] }));
const evenWeight = ({ position }) => 1 / perVolume[shellOf(position)];
const random = createRandom(5);
const measured = thinOut(all, evenWeight, MEASURED_COUNT, random);
// the few galaxies there are have to draw the threads
const filled = thinOut(fillGaps(measured, MIN_PATCH_GALAXIES), ({ crowding }) => crowding, FILLED_COUNT, random);
const furthest = positions.reduce((most, position) => Math.max(most, length(position)), 0);
console.log(`furthest: ${((furthest * LIGHT_YEARS_PER_PARSEC) / 1e3).toFixed(2)} billion light-years`);
console.log(`galaxies: ${survey.length}, measured ${measured.length}, made up ${filled.length}`);
await writeBinary('cosmos/data/cosmic-web.bin', encode(measured));
await writeBinary('cosmos/data/cosmic-web-filling.bin', encode(filled));
