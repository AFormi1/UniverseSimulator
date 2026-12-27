// Downloads the galaxies of the Sloan Digital Sky Survey and writes the extract for the cosmic web.
// Only needed when the selection changes: node scripts/prepare-cosmic-web.mjs
import { download, LIGHT_YEARS_PER_PARSEC, toByte, writeBinary, writePosition } from './catalog-tools.mjs';
import { createGrid, createRandom, distanceAt, length, subtract, unit } from './nearby-universe.mjs';

const DEG_TO_RAD = Math.PI / 180;
const MIN_REDSHIFT = 0.01;
const MAX_REDSHIFT = 0.25;
const DOWNLOAD_COUNT = 12;
const PARALLEL_DOWNLOADS = 3;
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
// the sky in patches of equal size, one with fewer galaxies counts as not surveyed
const LONGITUDE_PATCHES = 180;
const LATITUDE_PATCHES = 90;
const MIN_PATCH_GALAXIES = 15;
const TURN_CANDIDATES = 300;
const MAX_TURNS = 14;

// rows of the matrix from equatorial (J2000) to galactic axes
const TO_GALACTIC = [
  [-0.0548755604, -0.8734370902, -0.4838350155],
  [0.4941094279, -0.44482963, 0.7469822445],
  [-0.867666149, -0.1980763734, 0.4559837762],
];
const turn = (rows, vector) => rows.map((row) => row[0] * vector[0] + row[1] * vector[1] + row[2] * vector[2]);

function directionAt(rightAscensionDeg, declinationDeg) {
  const [ra, dec] = [rightAscensionDeg * DEG_TO_RAD, declinationDeg * DEG_TO_RAD];
  return turn(TO_GALACTIC, [Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec)]);
}

// the service only answers with a limited number of rows
async function downloadSurvey() {
  const step = (MAX_REDSHIFT - MIN_REDSHIFT) / DOWNLOAD_COUNT;
  const parts = Array.from({ length: DOWNLOAD_COUNT }, (_, index) => {
    const from = (MIN_REDSHIFT + index * step).toFixed(3);
    const to = (MIN_REDSHIFT + (index + 1) * step).toFixed(3);
    const query = `SELECT ra, dec, z FROM SpecObj WHERE class='GALAXY' AND zWarning=0 AND legacyPrimary=1 AND z >= ${from} AND z < ${to}`;
    return `https://skyserver.sdss.org/dr18/SkyServerWS/SearchTools/SqlSearch?format=csv&cmd=${encodeURIComponent(query)}`;
  });
  const rows = [];
  while (parts.length) {
    for (const answer of await Promise.all(parts.splice(0, PARALLEL_DOWNLOADS).map(download))) {
      for (const line of String(answer).split('\n')) {
        const fields = line.split(',').map(Number);
        if (fields.length === 3 && fields.every(Number.isFinite)) rows.push(fields);
      }
    }
  }
  return rows;
}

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

// keeps about the wanted number, each galaxy with a chance in proportion to its weight
function thinOut(galaxies, weightOf, wantedCount, random) {
  const weights = galaxies.map(weightOf);
  let factor = wantedCount / weights.reduce((sum, weight) => sum + weight, 0);
  // no chance is above 1, so the others have to make up for it
  for (let i = 0; i < 20; i++) factor *= wantedCount / weights.reduce((sum, weight) => sum + Math.min(1, weight * factor), 0);
  return galaxies.filter((_, index) => random() < weights[index] * factor);
}

const patchOf = ([x, y, z]) =>
  Math.min(LATITUDE_PATCHES - 1, Math.floor(((z + 1) / 2) * LATITUDE_PATCHES)) * LONGITUDE_PATCHES +
  Math.min(LONGITUDE_PATCHES - 1, Math.floor((Math.atan2(y, x) / (2 * Math.PI) + 0.5) * LONGITUDE_PATCHES));

const PATCH_CENTERS = Array.from({ length: LATITUDE_PATCHES * LONGITUDE_PATCHES }, (_, patch) => {
  const z = ((Math.floor(patch / LONGITUDE_PATCHES) + 0.5) / LATITUDE_PATCHES) * 2 - 1;
  const longitude = (((patch % LONGITUDE_PATCHES) + 0.5) / LONGITUDE_PATCHES - 0.5) * 2 * Math.PI;
  const width = Math.sqrt(1 - z * z);
  return [width * Math.cos(longitude), width * Math.sin(longitude), z];
});

function randomTurn(random) {
  const axis = unit([random() - 0.5, random() - 0.5, random() - 0.5]);
  const angle = random() * 2 * Math.PI;
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const [x, y, z] = axis;
  return [
    [c + x * x * (1 - c), x * y * (1 - c) - z * s, x * z * (1 - c) + y * s],
    [y * x * (1 - c) + z * s, c + y * y * (1 - c), y * z * (1 - c) - x * s],
    [z * x * (1 - c) - y * s, z * y * (1 - c) + x * s, c + z * z * (1 - c)],
  ];
}

// Made up: covers the rest of the sky with turned copies of the surveyed part, so that no place looks empty only
// because nobody has measured there.
function fillGaps(galaxies) {
  const random = createRandom(4);
  const counts = new Map();
  for (const { position } of galaxies) {
    const patch = patchOf(unit(position));
    counts.set(patch, (counts.get(patch) ?? 0) + 1);
  }
  const isSurveyed = PATCH_CENTERS.map((_, patch) => (counts.get(patch) ?? 0) >= MIN_PATCH_GALAXIES);
  const surveyedCenters = PATCH_CENTERS.filter((_, patch) => isSurveyed[patch]);
  console.log(`surveyed share of the sky: ${(surveyedCenters.length / PATCH_CENTERS.length).toFixed(2)}`);

  const isCovered = [...isSurveyed];
  const filled = [];
  for (let round = 0; round < MAX_TURNS; round++) {
    let best = { gain: 0 };
    for (let i = 0; i < TURN_CANDIDATES; i++) {
      const rows = randomTurn(random);
      const patches = new Set(surveyedCenters.map((center) => patchOf(turn(rows, center))).filter((patch) => !isCovered[patch]));
      if (patches.size > best.gain) best = { gain: patches.size, rows, patches };
    }
    if (!best.rows) break;
    for (const galaxy of galaxies) {
      const position = turn(best.rows, galaxy.position);
      if (best.patches.has(patchOf(unit(position)))) filled.push({ ...galaxy, position });
    }
    for (const patch of best.patches) isCovered[patch] = true;
  }
  console.log(`covered share of the sky: ${(isCovered.filter(Boolean).length / isCovered.length).toFixed(2)}`);
  return filled;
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

const survey = await downloadSurvey();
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
const filled = thinOut(fillGaps(measured), ({ crowding }) => crowding, FILLED_COUNT, random);
const furthest = positions.reduce((most, position) => Math.max(most, length(position)), 0);
console.log(`furthest: ${((furthest * LIGHT_YEARS_PER_PARSEC) / 1e3).toFixed(2)} billion light-years`);
console.log(`galaxies: ${survey.length}, measured ${measured.length}, made up ${filled.length}`);
await writeBinary('cosmos/data/cosmic-web.bin', encode(measured));
await writeBinary('cosmos/data/cosmic-web-filling.bin', encode(filled));
