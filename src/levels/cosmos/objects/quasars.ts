import { BufferAttribute, BufferGeometry, type Object3D } from 'three';
import { lightYears } from '../../milky-way/coordinates';
import { fetchBytes } from '../../shared/fetch-data';
import fillingUrl from '../data/quasars-filling.bin?url';
import measuredUrl from '../data/quasars.bin?url';
import vertexShader from '../shaders/quasars.vert.glsl?raw';
import { createCatalogLayer, type CatalogLayer } from './catalog-layer';

// the files hold whole steps of this size, see scripts/prepare-quasars.mjs
const CATALOG_STEP = lightYears(1.5e6);

const MEASURED_LOOK = { colors: { nearColor: '#8fb6ff', farColor: '#ff9350' }, brightness: 0.8 };
const FILLING_LOOK = { colors: { nearColor: '#5a4590', farColor: '#7a3f78' }, brightness: 0.6 };

// The bright centres of the furthest galaxies, the measured ones and the made up ones.
export async function loadQuasars(parent: Object3D): Promise<CatalogLayer[]> {
  const catalogs = await Promise.all([measuredUrl, fillingUrl].map(fetchBytes));
  return [MEASURED_LOOK, FILLING_LOOK].map((look, index) => {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Int16Array(catalogs[index]), 3));
    return createCatalogLayer(parent, { ...look, geometry, vertexShader, step: CATALOG_STEP });
  });
}
