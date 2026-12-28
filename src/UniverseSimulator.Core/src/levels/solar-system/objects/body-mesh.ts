import {
  Color,
  LinearSRGBColorSpace,
  Mesh,
  SphereGeometry,
  Vector3,
  type Scene,
  type ShaderMaterial,
} from 'three';
import { addObject, createMaterial } from '../../../engine/materials';
import noise from '../../../engine/shaders/noise.glsl?raw';
import { EARTH_ID, type CelestialBody, type Surface } from '../data/bodies';
import { SITES } from '../data/sites';
import fragmentShader from '../shaders/body.frag.glsl?raw';
import vertexShader from '../shaders/surface.vert.glsl?raw';
import dayTextureUrl from '../textures/earth-day.jpg';
import nightTextureUrl from '../textures/earth-night.jpg';
import { loadTexture } from './surface-map';

export type BodyMesh = Mesh<SphereGeometry, ShaderMaterial>;

const FINE_BODY_IDS: ReadonlySet<string> = new Set([EARTH_ID, ...SITES.map(({ parentId }) => parentId)]);

const SHADER_KIND: Record<Surface, number> = { rock: 0, bands: 1, gas: 2, earth: 3, star: 4 };

export function createBodyMeshFactory(scene: Scene, sphere: SphereGeometry): (body: CelestialBody) => BodyMesh {
  const dayTexture = loadTexture(dayTextureUrl);
  const nightTexture = loadTexture(nightTextureUrl);
  // from as close as satellites and landing sites the horizon would have corners
  const fineSphere = new SphereGeometry(1, 256, 128);
  return (body) => {
    const [a, b, c] = body.palette.map((color) => new Color().setStyle(color, LinearSRGBColorSpace));
    const material = createMaterial(vertexShader, noise + fragmentShader, {
      a: { value: a },
      b: { value: b },
      c: { value: c },
      // direction to the Sun, in the scene and in the body's own frame
      sun: { value: new Vector3(1, 0, 0) },
      ls: { value: new Vector3(1, 0, 0) },
      s: { value: body.patternScale },
      kind: { value: SHADER_KIND[body.surface] },
      cap: { value: Number(!!body.hasPolarCap) },
      spot: { value: Number(!!body.hasGreatSpot) },
      ring: { value: Number(!!body.hasRings) },
      tx: { value: dayTexture },
      tn: { value: nightTexture },
      // light at night, for looking at a landing site
      lamp: { value: 0 },
      // photo of the surface and how much of it covers the generated pattern
      map: { value: null },
      mapAmount: { value: 0 },
    });
    return addObject(scene, new Mesh(FINE_BODY_IDS.has(body.id) ? fineSphere : sphere, material));
  };
}
