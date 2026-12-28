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

// Int16 in the axes of the scene: to the centre, north, against the rotation
export function writePosition(bytes, offset, [toCenter, withRotation, north], lightYearsPerStep) {
  [toCenter, north, -withRotation].forEach((megaparsecs, axis) =>
    bytes.writeInt16LE(Math.round((megaparsecs * 1e6 * LIGHT_YEARS_PER_PARSEC) / lightYearsPerStep), offset + axis * 2),
  );
}

// 0 to 1 as one byte
export const toByte = (value) => Math.round(Math.min(1, Math.max(0, value)) * 255);

export async function writeBinary(path, bytes) {
  await writeFile(outputUrl(path), bytes);
  console.log(`${path}: ${bytes.length} bytes`);
}

export async function writeRows(path, rows, minimumCount) {
  if (rows.length < minimumCount) throw new Error(`Only ${rows.length} rows for ${path}`);
  await writeFile(outputUrl(path), `[\n${rows.map((row) => JSON.stringify(row)).join(',\n')}\n]\n`);
  console.log(`${path}: ${rows.length}`);
}
