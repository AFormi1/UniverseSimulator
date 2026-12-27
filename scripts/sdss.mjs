// What the extracts of the Sloan Digital Sky Survey have in common.
import { download } from './catalog-tools.mjs';
import { createRandom, unit } from './nearby-universe.mjs';

const DEG_TO_RAD = Math.PI / 180;
const PARALLEL_DOWNLOADS = 3;
// the sky in patches of equal size
const LONGITUDE_PATCHES = 180;
const LATITUDE_PATCHES = 90;
const TURN_CANDIDATES = 300;
const MAX_TURNS = 14;

// rows of the matrix from equatorial (J2000) to galactic axes
const TO_GALACTIC = [
  [-0.0548755604, -0.8734370902, -0.4838350155],
  [0.4941094279, -0.44482963, 0.7469822445],
  [-0.867666149, -0.1980763734, 0.4559837762],
];
const turn = (rows, vector) => rows.map((row) => row[0] * vector[0] + row[1] * vector[1] + row[2] * vector[2]);

export function directionAt(rightAscensionDeg, declinationDeg) {
  const [ra, dec] = [rightAscensionDeg * DEG_TO_RAD, declinationDeg * DEG_TO_RAD];
  return turn(TO_GALACTIC, [Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec)]);
}

// Right ascension, declination and redshift. The service only answers with a limited number of rows, so there is one
// request between each two of the redshifts.
export async function downloadSurvey(condition, redshifts) {
  const parts = redshifts.slice(1).map((to, index) => {
    const range = `z >= ${redshifts[index].toFixed(3)} AND z < ${to.toFixed(3)}`;
    const query = `SELECT ra, dec, z FROM SpecObj WHERE ${condition} AND zWarning=0 AND ${range}`;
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

// keeps about the wanted number, each galaxy with a chance in proportion to its weight
export function thinOut(galaxies, weightOf, wantedCount, random) {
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
export function fillGaps(galaxies, minPatchGalaxies) {
  const random = createRandom(4);
  const counts = new Map();
  for (const { position } of galaxies) {
    const patch = patchOf(unit(position));
    counts.set(patch, (counts.get(patch) ?? 0) + 1);
  }
  const isSurveyed = PATCH_CENTERS.map((_, patch) => (counts.get(patch) ?? 0) >= minPatchGalaxies);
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
