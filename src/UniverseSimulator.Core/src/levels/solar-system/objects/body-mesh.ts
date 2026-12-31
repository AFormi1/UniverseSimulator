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

// distance to the middle of a body, in its radii, from which on its horizon would have corners
const FINE_DISTANCE = 4;
let fineSphere: SphereGeometry | undefined;

// only the few bodies that are looked at from close by need the many triangles
export function refineWhenClose(mesh: BodyMesh, cameraDistance: number): void {
  if (mesh.geometry === fineSphere || cameraDistance > mesh.scale.x * FINE_DISTANCE) return;
  fineSphere ??= new SphereGeometry(1, 256, 128);
  mesh.geometry = fineSphere;
}

const SHADER_KIND: Record<Surface, number> = { rock: 0, bands: 1, gas: 2, earth: 3, star: 4 };

export function createBodyMeshFactory(scene: Scene, sphere: SphereGeometry): (body: CelestialBody) => BodyMesh {
  const dayTexture = loadTexture(dayTextureUrl);
  const nightTexture = loadTexture(nightTextureUrl);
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
      // 1 for the sharp edge between day and night of a world without air, instead of the soft one that suits all bodies
      crisp: { value: 0 },
      // photo of the surface and how much of it covers the generated pattern
      map: { value: null },
      mapAmount: { value: 0 },
    });
    return addObject(scene, new Mesh(sphere, material));
  };
}
