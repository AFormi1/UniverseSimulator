// Downloads the quasars of the Sloan Digital Sky Survey and writes the extract for the observable universe.
// Only needed when the selection changes: node scripts/prepare-quasars.mjs
import { LIGHT_YEARS_PER_PARSEC, writeBinary, writePosition } from './catalog-tools.mjs';
import { createRandom, length } from './nearby-universe.mjs';
import { directionAt, downloadSurvey, fillGaps, thinOut } from './sdss.mjs';

const REDSHIFTS = [0.3, 0.7, 1, 1.3, 1.6, 1.9, 2.2, 2.5, 3, 7];
const MIN_SURVEY_COUNT = 700000;
// how many quasars the app gets
const MEASURED_COUNT = 110000;
const FILLED_COUNT = 110000;
// also in src/levels/cosmos/objects/quasars.ts
const LIGHT_YEARS_PER_STEP = 1500000;
const MIN_PATCH_QUASARS = 8;
// in megaparsecs
const SHELL_WIDTH = 100;

// Planck 2018, kilometres per second per megaparsec
const HUBBLE_CONSTANT = 67.7;
const LIGHT_SPEED = 299792.458;
const MATTER_SHARE = 0.31;
const RADIATION_SHARE = 9.1e-5;
const INTEGRATION_STEPS = 400;

// Megaparsecs to where it is today. The short formula of the nearer galaxies is too rough this far out.
function distanceTodayAt(redshift) {
  const expansionAt = (z) =>
    Math.sqrt(MATTER_SHARE * (1 + z) ** 3 + RADIATION_SHARE * (1 + z) ** 4 + 1 - MATTER_SHARE - RADIATION_SHARE);
  // even steps of the logarithm, so that it also works for the background radiation
  const step = Math.log(1 + redshift) / INTEGRATION_STEPS;
  let sum = 0;
  for (let i = 0; i < INTEGRATION_STEPS; i++) {
    const growth = Math.exp((i + 0.5) * step);
    sum += (growth * step) / expansionAt(growth - 1);
  }
  return (LIGHT_SPEED / HUBBLE_CONSTANT) * sum;
}

const placeAt = (rightAscension, declination, redshift) =>
  directionAt(rightAscension, declination).map((value) => value * distanceTodayAt(redshift));

// for src/levels/cosmos/data/distant-objects.ts
for (const [name, ...place] of [
  ['3C 273', 187.27792, 2.05239, 0.158],
  ['TON 618', 187.10405, 31.47714, 2.219],
  ['J0313-1806', 48.43267, -18.11011, 7.642],
  ['MoM-z14', 150.09333, 2.27316, 14.44],
  ['background radiation', 0, 0, 1090],
]) {
  const position = placeAt(...place);
  const distance = length(position);
  const longitude = (Math.atan2(position[1], position[0]) * 180) / Math.PI;
  const latitude = (Math.asin(position[2] / distance) * 180) / Math.PI;
  const billionLightYears = (distance * LIGHT_YEARS_PER_PARSEC) / 1e3;
  console.log(`${name}: ${((longitude + 360) % 360).toFixed(1)}, ${latitude.toFixed(1)}, ${billionLightYears.toFixed(2)} billion light-years`);
}

const survey = await downloadSurvey("class='QSO' AND sciencePrimary=1", REDSHIFTS);
if (survey.length < MIN_SURVEY_COUNT) throw new Error(`Only ${survey.length} quasars`);
const quasars = survey.map((row) => ({ position: placeAt(...row) }));

const shellOf = ({ position }) => Math.floor(length(position) / SHELL_WIDTH);
const counts = [];
for (const quasar of quasars) counts[shellOf(quasar)] = (counts[shellOf(quasar)] ?? 0) + 1;
// The survey looked for some distances more than for others. This evens it out in part, the many around 18 billion
// light-years are real.
const evenWeight = (quasar) => {
  const shell = shellOf(quasar);
  return Math.sqrt(((shell + 1) ** 3 - shell ** 3) / counts[shell]);
};
const random = createRandom(6);
const measured = thinOut(quasars, evenWeight, MEASURED_COUNT, random);
const filled = thinOut(fillGaps(measured, MIN_PATCH_QUASARS), () => 1, FILLED_COUNT, random);
console.log(`quasars: ${survey.length}, measured ${measured.length}, made up ${filled.length}`);

function encode(points) {
  const bytes = Buffer.alloc(points.length * 6);
  points.forEach(({ position }, index) => writePosition(bytes, index * 6, position, LIGHT_YEARS_PER_STEP));
  return bytes;
}
await writeBinary('cosmos/data/quasars.bin', encode(measured));
await writeBinary('cosmos/data/quasars-filling.bin', encode(filled));
