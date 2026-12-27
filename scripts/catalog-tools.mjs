// What the scripts that prepare the catalogues have in common.
//
// All positions are light-years from the Sun in galactic axes:
// x to the galactic centre, y in the direction of rotation, z to the galactic north pole.
import { writeFile } from 'node:fs/promises';

export const LIGHT_YEARS_PER_PARSEC = 3.26156;
const DEG_TO_RAD = Math.PI / 180;

const outputUrl = (path) => new URL(`../src/levels/${path}`, import.meta.url);

export async function download(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} for ${url}`);
  return Buffer.from(await response.arrayBuffer());
}

export const round = (value, digits) => Number(value.toFixed(digits));

export function fromGalactic(longitudeDeg, latitudeDeg, distanceParsecs) {
  const distance = distanceParsecs * LIGHT_YEARS_PER_PARSEC;
  const planeDistance = distance * Math.cos(latitudeDeg * DEG_TO_RAD);
  return [
    planeDistance * Math.cos(longitudeDeg * DEG_TO_RAD),
    planeDistance * Math.sin(longitudeDeg * DEG_TO_RAD),
    distance * Math.sin(latitudeDeg * DEG_TO_RAD),
  ];
}

export async function writeRows(path, rows, minimumCount) {
  if (rows.length < minimumCount) throw new Error(`Only ${rows.length} rows for ${path}`);
  await writeFile(outputUrl(path), `[\n${rows.map((row) => JSON.stringify(row)).join(',\n')}\n]\n`);
  console.log(`${path}: ${rows.length}`);
}
