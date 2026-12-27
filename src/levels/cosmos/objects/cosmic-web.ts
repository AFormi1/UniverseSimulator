import { BufferAttribute, BufferGeometry, type Object3D } from 'three';
import { lightYears } from '../../milky-way/coordinates';
import { fetchBytes } from '../../shared/fetch-data';
import fillingUrl from '../data/cosmic-web-filling.bin?url';
import measuredUrl from '../data/cosmic-web.bin?url';
import vertexShader from '../shaders/cosmic-web.vert.glsl?raw';
import { createCatalogLayer, type CatalogLayer } from './catalog-layer';

// the files hold whole steps of this size, see scripts/prepare-cosmic-web.mjs
const CATALOG_STEP = lightYears(100000);
// Int16 position and crowding
const BYTES_PER_GALAXY = 7;

// threads for lonely galaxies and knots for those in the middle of a crowd
const MEASURED_LOOK = { colors: { threadColor: '#4f7dff', knotColor: '#ffd9a0' }, brightness: 1 };
const FILLING_LOOK = { colors: { threadColor: '#4a3a78', knotColor: '#9a78c8' }, brightness: 0.55 };

function createGeometry(catalog: ArrayBuffer): BufferGeometry {
  const count = catalog.byteLength / BYTES_PER_GALAXY;
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Int16Array(catalog, 0, count * 3), 3));
  geometry.setAttribute('crowding', new BufferAttribute(new Uint8Array(catalog, count * 6, count), 1, true));
  return geometry;
}

// Galaxies far beyond our neighbourhood, the measured ones and the made up ones.
export async function loadCosmicWeb(parent: Object3D): Promise<CatalogLayer[]> {
  const catalogs = await Promise.all([measuredUrl, fillingUrl].map(fetchBytes));
  return [MEASURED_LOOK, FILLING_LOOK].map((look, index) =>
    createCatalogLayer(parent, { ...look, geometry: createGeometry(catalogs[index]), vertexShader, step: CATALOG_STEP }),
  );
}
