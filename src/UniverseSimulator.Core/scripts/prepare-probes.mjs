// Loads the paths of space probes from NASA/JPL Horizons and writes the few points that are needed to draw them.
//
// Each row: seconds since 1970, position in AU, velocity in AU per day, both from the Sun in the axes of the scene:
// x to the vernal equinox, y to the north pole of the ecliptic. In between the program interpolates with cubic curves.
//
// The planets of the program are a little off those of JPL, which is more than a probe is away when it passes one.
// Near a planet the path is therefore built from the way of the probe around that planet, so that its distance to it is
// right. JPL knows it better too: the older parts are off by thousands of kilometres seen from the Sun.
import { AstroTime, Body, HelioState } from 'astronomy-engine';
import { round, writeRows } from './catalog-tools.mjs';

const API_URL = 'https://ssd.jpl.nasa.gov/api/horizons.api';
const DAY_SECONDS = 86400;
const J2000_JULIAN_DAY = 2451545;
const OBLIQUITY = 0.4090928;
const SUN_CENTER = '500@10';
// days from an encounter up to which the path fully moves with the planet, and from which it does not at all
const FULL_SHIFT_DAYS = 10;
const NO_SHIFT_DAYS = 30;
const CLOSE_DAYS = 5;
// allowed error of the interpolation in AU
const CLOSE_TOLERANCE = 5e-7;
const CRUISE_TOLERANCE = 2e-5;

const PROBES = [
  {
    file: 'solar-system/data/voyager-1.json',
    horizonsId: '-31',
    // [end, step] of each part
    startDate: '1977-09-05 14:00',
    parts: [
      ['1977-09-08', '15m'], ['1977-10-06', '6h'], ['1979-02-02', '4d'],
      ['1979-03-03', '6h'], ['1979-03-08', '10m'], ['1979-04-06', '6h'], ['1980-10-12', '4d'],
      ['1980-11-10', '6h'], ['1980-11-15', '10m'], ['1980-12-14', '6h'], ['1982-12-01', '5d'],
      ['2100-01-01', '100d'],
    ],
    encounters: [
      { body: Body.Earth, horizonsId: '399', date: '1977-09-05T14:00Z' },
      { body: Body.Jupiter, horizonsId: '599', date: '1979-03-05T12:00Z' },
      { body: Body.Saturn, horizonsId: '699', date: '1980-11-12T23:45Z' },
    ],
  },
  {
    file: 'solar-system/data/voyager-2.json',
    horizonsId: '-32',
    startDate: '1977-08-20 15:33',
    parts: [
      ['1977-08-23', '15m'], ['1977-09-20', '6h'], ['1979-06-08', '4d'],
      ['1979-07-07', '6h'], ['1979-07-12', '10m'], ['1979-08-10', '6h'], ['1981-07-25', '4d'],
      ['1981-08-23', '6h'], ['1981-08-29', '10m'], ['1981-09-26', '6h'], ['1985-12-24', '5d'],
      ['1986-01-22', '6h'], ['1986-01-27', '10m'], ['1986-02-24', '6h'], ['1989-07-25', '5d'],
      ['1989-08-23', '6h'], ['1989-08-30', '5m'], ['1989-09-26', '6h'], ['1991-09-01', '5d'],
      ['2100-01-01', '100d'],
    ],
    encounters: [
      { body: Body.Earth, horizonsId: '399', date: '1977-08-20T15:33Z' },
      { body: Body.Jupiter, horizonsId: '599', date: '1979-07-09T22:30Z' },
      { body: Body.Saturn, horizonsId: '699', date: '1981-08-26T03:25Z' },
      { body: Body.Uranus, horizonsId: '799', date: '1986-01-24T18:00Z' },
      { body: Body.Neptune, horizonsId: '899', date: '1989-08-25T03:55Z' },
    ],
  },
];

async function loadVectors(horizonsId, center, start, stop, step) {
  const parameters = {
    COMMAND: horizonsId, OBJ_DATA: 'NO', MAKE_EPHEM: 'YES', EPHEM_TYPE: 'VECTORS', CENTER: center,
    START_TIME: start, STOP_TIME: stop, STEP_SIZE: step,
    VEC_TABLE: '2', OUT_UNITS: 'AU-D', REF_PLANE: 'FRAME', CSV_FORMAT: 'YES',
  };
  const search = Object.entries(parameters).map(([name, value]) => `${name}=${encodeURIComponent(`'${value}'`)}`);
  const response = await fetch(`${API_URL}?format=json&${search.join('&')}`);
  if (!response.ok) throw new Error(`${response.status} from Horizons`);
  const { result } = await response.json();
  const table = result?.match(/\$\$SOE\n([\s\S]*)\$\$EOE/)?.[1];
  if (!table) throw new Error(`No vectors for ${horizonsId} from ${start}: ${result}`);
  return table.trim().split('\n').map((line) => {
    const cells = line.split(',');
    return { time: AstroTime.FromTerrestrialTime(cells[0] - J2000_JULIAN_DAY), state: cells.slice(2, 8).map(Number) };
  });
}

// the last point of a part is the first one of the next
async function loadPath({ horizonsId, startDate, parts }, center) {
  const rows = [];
  let start = startDate;
  for (const [stop, step] of parts) {
    const part = await loadVectors(horizonsId, center, start, stop, step);
    const lastTt = rows.at(-1)?.time.tt ?? -Infinity;
    rows.push(...part.filter(({ time }) => time.tt > lastTt + 1e-6));
    start = stop;
  }
  return rows;
}

const daysBetween = (time, date) => Math.abs(time.date - new Date(date)) / 1e3 / DAY_SECONDS;

// 1 near the encounter, 0 far away, with its change per day
function shiftShare(time, date) {
  const range = NO_SHIFT_DAYS - FULL_SHIFT_DAYS;
  const u = Math.min(1, Math.max(0, (NO_SHIFT_DAYS - daysBetween(time, date)) / range));
  const direction = time.date < new Date(date) ? 1 : -1;
  return { share: u * u * (3 - 2 * u), change: (direction * 6 * u * (1 - u)) / range };
}

function moveWithPlanet(path, pathAroundPlanet, { body, date }) {
  path.forEach(({ time, state }, index) => {
    const { share, change } = shiftShare(time, date);
    if (!share) return;
    const planet = HelioState(body, time);
    const shown = [planet.x, planet.y, planet.z, planet.vx, planet.vy, planet.vz];
    const offset = shown.map((value, axis) => value + pathAroundPlanet[index].state[axis] - state[axis]);
    for (let axis = 0; axis < 3; axis++) {
      state[axis] += share * offset[axis];
      state[axis + 3] += share * offset[axis + 3] + change * offset[axis];
    }
  });
}

const toScene = ([x, y, z]) => [
  x,
  -y * Math.sin(OBLIQUITY) + z * Math.cos(OBLIQUITY),
  -(y * Math.cos(OBLIQUITY) + z * Math.sin(OBLIQUITY)),
];

// has to do the same as positionAt in trajectory.ts
function interpolate(from, to, seconds) {
  const days = (to[0] - from[0]) / DAY_SECONDS;
  const u = (seconds - from[0]) / (to[0] - from[0]);
  const v = 1 - u;
  return [1, 2, 3].map(
    (axis) =>
      (1 + 2 * u) * v * v * from[axis] + u * v * v * days * from[axis + 3] +
      u * u * (3 - 2 * u) * to[axis] - u * u * v * days * to[axis + 3],
  );
}

// keeps a point only where the curve would leave the path without it
function thinOut(rows, toleranceAt) {
  const isGoodCurve = (first, last) => {
    for (let index = first + 1; index < last; index++) {
      const point = interpolate(rows[first], rows[last], rows[index][0]);
      if (Math.hypot(...point.map((value, axis) => value - rows[index][axis + 1])) > toleranceAt(rows[index][0])) return false;
    }
    return true;
  };
  const kept = [rows[0]];
  for (let first = 0; first < rows.length - 1; ) {
    let last = first + 1;
    while (last + 1 < rows.length && isGoodCurve(first, last + 1)) last++;
    kept.push(rows[last]);
    first = last;
  }
  return kept;
}

for (const probe of PROBES) {
  const path = await loadPath(probe, SUN_CENTER);
  for (const encounter of probe.encounters) {
    moveWithPlanet(path, await loadPath(probe, `500@${encounter.horizonsId}`), encounter);
  }
  const rows = path.map(({ time, state }) => [
    Math.round(time.date / 1e3),
    ...toScene(state.slice(0, 3)).map((value) => round(value, 8)),
    ...toScene(state.slice(3)).map((value) => round(value, 9)),
  ]);
  const toleranceAt = (seconds) => {
    const time = { date: new Date(seconds * 1e3) };
    return probe.encounters.some(({ date }) => daysBetween(time, date) < CLOSE_DAYS) ? CLOSE_TOLERANCE : CRUISE_TOLERANCE;
  };
  await writeRows(probe.file, thinOut(rows, toleranceAt), 50);
}
