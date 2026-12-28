// Downloads the galaxy catalogues and writes the small extracts the app ships with.
// Only needed when a catalogue or a selection changes: node scripts/prepare-cosmos-data.mjs
import {
  download, fromGalactic, LIGHT_YEARS_PER_PARSEC, round, toByte, writeBinary, writePosition, writeRows,
} from './catalog-tools.mjs';
import { length, measureDensities, megaparsecsAt, placeGalaxies, traceFlow } from './nearby-universe.mjs';

const DWARF_GALAXIES_URL =
  'https://raw.githubusercontent.com/apace7/local_volume_database/v1.1.3/data/dwarf_all.csv';
// further out the catalogue is not complete
const MAX_DISTANCE_KILOPARSECS = 3000;
// where the size or the brightness has not been measured
const TYPICAL_RADIUS_PARSECS = 300;
const TYPICAL_MAGNITUDE = -8;
// they turn together with the Milky Way in the app
const MILKY_WAY_HOSTS = ['mw', 'lmc'];
// drawn one by one, see src/levels/cosmos/data/galaxies.ts
const NAMED_GALAXIES = [
  'lmc', 'smc', 'fornax_1', 'leo_1', 'm_032', 'ngc_0205', 'ngc_0147', 'ngc_0185', 'ic_0010', 'ngc_6822', 'ic_1613', 'wlm',
];

const VIZIER_URL = 'https://vizier.cfa.harvard.edu/viz-bin/asu-tsv?-out.max=unlimited&-source=J/ApJ/944/94';
const MEASURED_GALAXIES_URL = `${VIZIER_URL}/table2&-out=1PGC,GLON,GLAT`;
const MEASURED_GROUPS_URL = `${VIZIER_URL}/groups&-out=1PGC,DMzp,e_DMzp,Vcmb`;
const SURVEY_QUERY =
  'SELECT TOP 60000 lii, bii, ks_mag_0_tot, radial_velocity FROM twomassrsc WHERE radial_velocity IS NOT NULL';
const SURVEY_URL =
  'https://heasarc.gsfc.nasa.gov/xamin/vo/tap/sync?REQUEST=doQuery&LANG=ADQL&QUERY=' + encodeURIComponent(SURVEY_QUERY);
// in megaparsecs, further out the survey only has a few very bright galaxies
const MAX_SURVEY_DISTANCE = 300;
// also in src/levels/cosmos/objects/nearby-galaxies.ts
const LIGHT_YEARS_PER_STEP = 40000;
// in megaparsecs, the middle and size of Laniakea after Tully et al. 2014, also in src/levels/cosmos/data/laniakea.ts
const LANIAKEA_FLOW = {
  center: [40.3, -48.7, 16.5], radius: 80, lineCount: 260, stepCount: 70, stepLength: 1.5, smoothing: 6,
};
// longitude, latitude and rough distance in megaparsecs, only to see whether the places come out right
const CHECKED_CLUSTERS = [
  ['Virgo', 283.8, 74.5, 16.5], ['Fornax', 236.7, -53.6, 19], ['Centaurus', 302.4, 21.6, 45], ['Hydra', 269.6, 26.5, 53],
  ['Norma', 325.3, -7.3, 66], ['Perseus', 150.6, -13.3, 69], ['Coma', 58.1, 88, 95],
];

// position, half-light radius in light-years, absolute magnitude, 1 with gas for new stars, 1 near the Milky Way
function parseDwarfGalaxies(csv) {
  const [header, ...lines] = csv.trim().split('\n').map((line) => line.trim().split(','));
  const galaxies = lines.map((fields) => Object.fromEntries(header.map((name, index) => [name, fields[index]])));
  const missingName = NAMED_GALAXIES.find((key) => !galaxies.some((galaxy) => galaxy.key === key));
  if (missingName) throw new Error(`${missingName} is not in the catalogue`);
  return galaxies
    .filter(
      ({ key, confirmed_galaxy, distance }) =>
        confirmed_galaxy === '1' &&
        distance !== '' &&
        Number(distance) < MAX_DISTANCE_KILOPARSECS &&
        !NAMED_GALAXIES.includes(key),
    )
    .map((galaxy) => [
      ...fromGalactic(Number(galaxy.ll), Number(galaxy.bb), Number(galaxy.distance) * 1e3).map((value) => round(value, 0)),
      round((Number(galaxy.rhalf_physical) || TYPICAL_RADIUS_PARSECS) * LIGHT_YEARS_PER_PARSEC, 0),
      round(Number(galaxy.M_V) || TYPICAL_MAGNITUDE, 1),
      Number(galaxy.mass_HI !== ''),
      Number(MILKY_WAY_HOSTS.includes(galaxy.host)),
    ]);
}

// a VOTable whose columns are all numbers, the rows follow each other in base64
function parseVoTable(xml) {
  const types = [...xml.matchAll(/<FIELD[^>]*datatype="(\w+)"/g)].map(([, type]) => type);
  const stream = xml.match(/<STREAM[^>]*>([^<]*)<\/STREAM>/);
  if (!stream) throw new Error('The answer has no table');
  const bytes = Buffer.from(stream[1], 'base64');
  const readers = {
    double: { size: 8, read: (offset) => bytes.readDoubleBE(offset) },
    float: { size: 4, read: (offset) => bytes.readFloatBE(offset) },
    int: { size: 4, read: (offset) => bytes.readInt32BE(offset) },
  };
  const columns = types.map((type) => readers[type]);
  if (columns.includes(undefined)) throw new Error(`Unknown column type in ${types}`);
  const rows = [];
  for (let offset = 0; offset < bytes.length; ) {
    rows.push(
      columns.map(({ size, read }) => {
        offset += size;
        return read(offset - size);
      }),
    );
  }
  return rows;
}

const parseTsv = (table) =>
  table
    .split('\n')
    .map((line) => line.split('\t').map((field) => (field.trim() ? Number(field) : NaN)))
    .filter((fields) => fields.length > 1 && fields.every(Number.isFinite));

// Int16 positions of all galaxies as in the scene (to the centre, north, against the rotation), then for each one a
// byte for its luminosity and one for the density around it
function encodeGalaxies(galaxies) {
  const densities = measureDensities(galaxies);
  const bytes = Buffer.alloc(galaxies.length * 8);
  galaxies.forEach(({ position, luminosity }, index) => {
    writePosition(bytes, index * 6, position, LIGHT_YEARS_PER_STEP);
    bytes[galaxies.length * 6 + index] = toByte((Math.log10(luminosity) + 2) / 3);
    bytes[galaxies.length * 7 + index] = toByte(Math.log10(densities[index]) / 2.5);
  });
  return bytes;
}

// for each line the number of its points, followed by their positions, all as Int16
function encodeLines(lines) {
  return Buffer.concat(
    lines.map((line) => {
      const bytes = Buffer.alloc(2 + line.length * 6);
      bytes.writeInt16LE(line.length);
      line.forEach((position, index) => writePosition(bytes, 2 + index * 6, position, LIGHT_YEARS_PER_STEP));
      return bytes;
    }),
  );
}

const [dwarfGalaxies, survey, measuredGalaxies, measuredGroups] = (
  await Promise.all([DWARF_GALAXIES_URL, SURVEY_URL, MEASURED_GALAXIES_URL, MEASURED_GROUPS_URL].map(download))
).map(String);
const surveyGalaxies = parseVoTable(survey);
const galaxies = placeGalaxies(surveyGalaxies, parseTsv(measuredGalaxies), parseTsv(measuredGroups)).filter(
  ({ distance }) => distance > MAX_DISTANCE_KILOPARSECS / 1e3 && distance < MAX_SURVEY_DISTANCE,
);
if (galaxies.length < 42000) throw new Error(`Only ${galaxies.length} of ${surveyGalaxies.length} galaxies`);
console.log(`galaxies: ${galaxies.length}`);
for (const [name, longitude, latitude, distance] of CHECKED_CLUSTERS) {
  const center = megaparsecsAt(longitude, latitude, distance);
  const members = galaxies.filter(({ position }) => length(position.map((value, axis) => value - center[axis])) < 12);
  const [largest] = members.toSorted((a, b) => b.memberCount - a.memberCount);
  const millionLightYears = largest && largest.distance * LIGHT_YEARS_PER_PARSEC;
  console.log(`${name}: ${largest?.memberCount} galaxies at ${millionLightYears?.toFixed(0)} million light-years`);
}
await writeBinary('cosmos/data/nearby-galaxies.bin', encodeGalaxies(galaxies));
await writeBinary('cosmos/data/laniakea-flow.bin', encodeLines(traceFlow(galaxies, LANIAKEA_FLOW)));
await writeRows('cosmos/data/dwarf-galaxies.json', parseDwarfGalaxies(dwarfGalaxies), 140);
