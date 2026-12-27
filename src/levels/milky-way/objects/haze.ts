import {
  HalfFloatType,
  Matrix3,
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
  update(camera: PerspectiveCamera, origin: Vector3, exposure: number): void;
}

// The light of all the stars too faint to be drawn and the dust in front of it, summed up along each line of sight.
// viewHeight is set to the height of the picture in pixels.
export function createHaze(scene: Scene, map: GalaxyMap, viewHeight: { value: number }): Haze {
  const lens = new Vector4();
  const cameraPosition = new Vector3();
  const cameraRotation = new Matrix3();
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
  addObject(hazeScene, new Mesh(screen, createMaterial(vertexShader, fragmentShader, uniforms, options)));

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
    update(camera, origin, newExposure) {
      const { elements } = camera.projectionMatrix;
      lens.set(elements[0], elements[5], elements[8], elements[9]);
      cameraPosition.copy(camera.position).add(origin);
      cameraRotation.setFromMatrix4(camera.matrixWorld);
      exposure.value = newExposure;
    },
  };
}
