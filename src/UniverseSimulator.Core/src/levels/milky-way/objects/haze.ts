import {
  HalfFloatType,
  Matrix3,
  Matrix4,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
  type PerspectiveCamera,
  type WebGLRenderer,
} from 'three';
import { addObject, createMaterial } from '../../../engine/materials';
import { MAP_RADIUS, type GalaxyMap } from '../galaxy-map';
import blendFragmentShader from '../shaders/haze-blend.frag.glsl?raw';
import fragmentShader from '../shaders/haze.frag.glsl?raw';
import vertexShader from '../shaders/screen.vert.glsl?raw';

// the haze is soft, so fewer pixels than the screen has are enough
const PIXELS_PER_SCREEN_POINT = 0.6;

export interface Haze {
  // rotation is the one of the galaxy around the y axis
  update(camera: PerspectiveCamera, origin: Vector3, rotation: number, exposure: number): void;
}

// The light of all the stars too faint to be drawn and the dust in front of it, summed up along each line of sight.
// viewHeight is set to the height of the picture in pixels.
export function createHaze(scene: Scene, map: GalaxyMap, viewHeight: { value: number }): Haze {
  const lens = new Vector4();
  const cameraPosition = new Vector3();
  const cameraRotation = new Matrix3();
  const intoGalaxy = new Matrix4();
  const exposure = { value: 1 };
  const screen = new PlaneGeometry(2, 2);
  const screenCamera = new OrthographicCamera();
  const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
  const options = { depthTest: false, depthWrite: false };

  const hazeScene = new Scene();
  const uniforms = {
    map: { value: map.texture },
    mapRadius: { value: MAP_RADIUS },
    eye: { value: cameraPosition },
    eyeRotation: { value: cameraRotation },
    lens: { value: lens },
    exposure,
  };
  const hazeMaterial = createMaterial(vertexShader, fragmentShader, uniforms, options);
  addObject(hazeScene, new Mesh(screen, hazeMaterial));
  // never drawn, but this way the large shader is compiled ahead together with the scene
  addObject(scene, new Mesh(screen, hazeMaterial)).visible = false;

  const blendMaterial = createMaterial(vertexShader, blendFragmentShader, { haze: { value: target.texture } }, options);
  const picture = addObject(scene, new Mesh(screen, blendMaterial));
  // painted first and everything else on top of it
  picture.renderOrder = -1;
  const size = new Vector2();
  picture.onBeforeRender = (renderer: WebGLRenderer) => {
    renderer.getDrawingBufferSize(size);
    viewHeight.value = size.y;
    size.multiplyScalar(PIXELS_PER_SCREEN_POINT / renderer.getPixelRatio()).ceil();
    target.setSize(size.x, size.y);
    const previousTarget = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    renderer.render(hazeScene, screenCamera);
    renderer.setRenderTarget(previousTarget);
  };

  return {
    update(camera, origin, rotation, newExposure) {
      const { elements } = camera.projectionMatrix;
      lens.set(elements[0], elements[5], elements[8], elements[9]);
      // the density map stands still, so the camera is turned the other way
      intoGalaxy.makeRotationY(-rotation);
      cameraPosition.copy(camera.position).add(origin).applyMatrix4(intoGalaxy);
      cameraRotation.setFromMatrix4(intoGalaxy.multiply(camera.matrixWorld));
      exposure.value = newExposure;
    },
  };
}
