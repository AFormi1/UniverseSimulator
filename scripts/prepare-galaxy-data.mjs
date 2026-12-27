// Downloads the star and cluster catalogues and writes the small extracts the app ships with.
// Only needed when a catalogue or a selection changes: node scripts/prepare-galaxy-data.mjs
//
// All positions are light-years from the Sun in galactic axes:
// x to the galactic centre, y in the direction of rotation, z to the galactic north pole.
import { writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';

const LIGHT_YEARS_PER_PARSEC = 3.26156;
const DEG_TO_RAD = Math.PI / 180;
const FAINTEST_VISIBLE_MAGNITUDE = 6.5;
// HYG marks unknown distances with 100 000 parsecs
const MAX_STAR_DISTANCE_PARSECS = 5000;

const STARS_URL = 'https://codeberg.org/astronexus/hyg/media/branch/main/data/hyg/CURRENT/hyg_v44.csv.gz';
const GLOBULAR_CLUSTERS_URL = 'https://physics.mcmaster.ca/~harris/mwgc.dat';
const MASERS_URL = 'https://ar5iv.labs.arxiv.org/html/1910.03357';
// the reliable open clusters as the authors define them
const OPEN_CLUSTERS_URL =
  'https://vizier.cfa.harvard.edu/viz-bin/asu-tsv?-source=J/A%2BA/673/A114/clusters&-out.max=unlimited' +
  '&-out=GLON,GLAT,dist50&Type=o&CST=%3E5&CMDCl50=%3E0.5&GLON=';
// the server is slow for the whole catalogue at once
const LONGITUDE_RANGES = ['0..60', '60..90', '90..130', '130..200', '200..250', '250..285', '285..310', '310..360'];

const outputUrl = (path) => new URL(`../src/levels/${path}`, import.meta.url);

async function download(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} for ${url}`);
  return Buffer.from(await response.arrayBuffer());
}

const round = (value, digits) => Number(value.toFixed(digits));

function fromGalactic(longitudeDeg, latitudeDeg, distanceParsecs) {
  const distance = distanceParsecs * LIGHT_YEARS_PER_PARSEC;
  const planeDistance = distance * Math.cos(latitudeDeg * DEG_TO_RAD);
  return [
    planeDistance * Math.cos(longitudeDeg * DEG_TO_RAD),
    planeDistance * Math.sin(longitudeDeg * DEG_TO_RAD),
    distance * Math.sin(latitudeDeg * DEG_TO_RAD),
  ];
}

// rotation from equatorial J2000 to galactic axes
const EQUATORIAL_TO_GALACTIC = [
  [-0.0548755604, -0.8734370902, -0.4838350155],
  [0.4941094279, -0.44482963, 0.7469822445],
  [-0.867666149, -0.1980763734, 0.4559837762],
];

function parseStars(csv) {
  const [header, ...lines] = csv.trim().split('\n').map((line) => line.trim().replaceAll('"', '').split(','));
  const column = Object.fromEntries(header.map((name, index) => [name, index]));
  return lines
    .filter((fields) => {
      const distance = Number(fields[column.dist]);
      return (
        Number(fields[column.mag]) <= FAINTEST_VISIBLE_MAGNITUDE && distance > 0 && distance < MAX_STAR_DISTANCE_PARSECS
      );
    })
    .map((fields) => {
      const equatorial = [fields[column.x], fields[column.y], fields[column.z]].map(Number);
      const position = EQUATORIAL_TO_GALACTIC.map((row) =>
        round(row.reduce((sum, factor, axis) => sum + factor * equatorial[axis], 0) * LIGHT_YEARS_PER_PARSEC, 2),
      );
      return [...position, Number(fields[column.mag]), Number(fields[column.ci]), Number(fields[column.hip])];
    });
}

const parseOpenClusters = (table) =>
  table
    .split('\n')
    .map((line) => line.split('\t').map((field) => (field.trim() ? Number(field) : NaN)))
    .filter((fields) => fields.length === 3 && fields.every(Number.isFinite))
    .map((fields) => fromGalactic(...fields).map((value) => round(value, 0)));

// the first part of the file has a line per cluster that ends with the coordinates in kiloparsecs
function parseGlobularClusters(text) {
  const [firstPart] = text.split('Part II');
  return firstPart
    .split('\n')
    .map((line) => line.match(/[+-]\d\d \d\d \S+\s+([\d.]+)\s+(-?[\d.]+)\s+([\d.]+)\s+[\d.]+\s+-?[\d.]+\s+-?[\d.]+\s+-?[\d.]+\s*$/))
    .filter(Boolean)
    .map(([, longitude, latitude, distance]) =>
      fromGalactic(Number(longitude), Number(latitude), Number(distance) * 1e3).map((value) => round(value, 0)),
    );
}

// the names of the star-forming regions are their galactic coordinates, the first number with ± is the parallax
function parseMasers(html) {
  return [...html.matchAll(/<tr.*?<\/tr>/gs)]
    .map(([row]) =>
      row
        .replace(/<annotation.*?<\/annotation>/gs, '')
        .replace(/<[^>]+>/g, '')
        .replace(/\s|[\u200b\u2061-\u2064]/g, '')
        .replaceAll('−', '-'),
    )
    .map((text) => text.match(/^G(\d{3}\.\d\d)([+-]\d\d\.\d\d).*?:\d\d\.\d+[+-]\d\d:\d\d:\d\d\.\d{3}(\d+\.\d{3})±/))
    .filter(Boolean)
    .map(([, longitude, latitude, parallaxMas]) =>
      fromGalactic(Number(longitude), Number(latitude), 1e3 / Number(parallaxMas)).map((value) => round(value, 0)),
    );
}

async function writeRows(path, rows, minimumCount) {
  if (rows.length < minimumCount) throw new Error(`Only ${rows.length} rows for ${path}`);
  await writeFile(outputUrl(path), `[\n${rows.map((row) => JSON.stringify(row)).join(',\n')}\n]\n`);
  console.log(`${path}: ${rows.length}`);
}

const [stars, globularClusters, masers, ...openClusters] = await Promise.all(
  [STARS_URL, GLOBULAR_CLUSTERS_URL, MASERS_URL, ...LONGITUDE_RANGES.map((range) => OPEN_CLUSTERS_URL + range)].map(
    download,
  ),
);
await writeRows('shared/bright-stars.json', parseStars(gunzipSync(stars).toString()), 8000);
await writeRows('milky-way/data/globular-clusters.json', parseGlobularClusters(globularClusters.toString()), 150);
await writeRows('milky-way/data/star-forming-regions.json', parseMasers(masers.toString()), 190);
await writeRows('milky-way/data/open-clusters.json', openClusters.flatMap((part) => parseOpenClusters(part.toString())), 3900);
