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
import type { CelestialBody, Surface } from '../data/bodies';
import fragmentShader from '../shaders/body.frag.glsl?raw';
import vertexShader from '../shaders/surface.vert.glsl?raw';
import dayTextureUrl from '../textures/earth-day.jpg';
import nightTextureUrl from '../textures/earth-night.jpg';
import { loadTexture } from './surface-map';

export type BodyMesh = Mesh<SphereGeometry, ShaderMaterial>;

const SHADER_KIND: Record<Surface, number> = { rock: 0, bands: 1, gas: 2, earth: 3, star: 4 };

export function createBodyMeshFactory(scene: Scene, sphere: SphereGeometry): (body: CelestialBody) => BodyMesh {
  const dayTexture = loadTexture(dayTextureUrl);
  const nightTexture = loadTexture(nightTextureUrl);
  // satellites come so close to the Earth that its horizon would have corners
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
      // photo of the surface and how much of it covers the generated pattern
      map: { value: null },
      mapAmount: { value: 0 },
    });
    return addObject(scene, new Mesh(body.surface === 'earth' ? fineSphere : sphere, material));
  };
}
