import { RepeatWrapping, TextureLoader, type IUniform, type Texture } from 'three';
import jupiterUrl from '../textures/jupiter.jpg';
import marsUrl from '../textures/mars.jpg';
import mercuryUrl from '../textures/mercury.jpg';
import moonUrl from '../textures/moon.jpg';
import neptuneUrl from '../textures/neptune.jpg';
import saturnUrl from '../textures/saturn.jpg';
import uranusUrl from '../textures/uranus.jpg';
import venusUrl from '../textures/venus.jpg';

const MAP_URLS: Record<string, string> = {
  Mercury: mercuryUrl,
  Venus: venusUrl,
  Mars: marsUrl,
  Jupiter: jupiterUrl,
  Saturn: saturnUrl,
  Uranus: uranusUrl,
  Neptune: neptuneUrl,
  Moon: moonUrl,
};
// radius as a share of the view height from which the generated pattern is no longer good enough
const MIN_MAPPED_RADIUS = 0.015;
const FADE_PER_SECOND = 1.5;

export function loadTexture(url: string, onLoad?: () => void): Texture {
  const texture = new TextureLoader().load(url, onLoad);
  texture.wrapS = RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

export type SurfaceMap = (radiusShare: number, deltaSeconds: number) => void;

// loads the photo of a body when it is first seen from close by and fades it in
export function createSurfaceMap(
  bodyId: string,
  uniforms: { map: IUniform; mapAmount: IUniform<number> },
): SurfaceMap | undefined {
  const url = MAP_URLS[bodyId];
  if (!url) return undefined;
  let isRequested = false;
  let isLoaded = false;
  return (radiusShare, deltaSeconds) => {
    if (!isRequested && radiusShare > MIN_MAPPED_RADIUS) {
      isRequested = true;
      uniforms.map.value = loadTexture(url, () => {
        isLoaded = true;
      });
    }
    if (isLoaded) uniforms.mapAmount.value = Math.min(1, uniforms.mapAmount.value + deltaSeconds * FADE_PER_SECOND);
  };
}
