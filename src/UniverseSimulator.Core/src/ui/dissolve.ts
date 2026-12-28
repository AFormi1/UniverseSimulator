import { query } from './dom';

const DISSOLVE_MS = 800;

export interface Dissolve {
  // Keeps the current picture on top and lets it fade away. centerY is the height the zoom leads to, in pixels.
  // The picture has to be drawn right before, a WebGL canvas forgets it afterwards.
  start(centerY: number): void;
  // the old picture zooms together with the new one, otherwise it would seem to stand still
  followZoom(cameraDistance: number): void;
}

export function createDissolve(source: HTMLCanvasElement): Dissolve {
  const afterimage = query<HTMLCanvasElement>('#afterimage');
  let animation: Animation | null = null;
  // in the first frame with the new picture
  let startDistance: number | null = null;
  return {
    start(centerY) {
      afterimage.width = source.width;
      afterimage.height = source.height;
      afterimage.getContext('2d')?.drawImage(source, 0, 0);
      afterimage.style.transformOrigin = `50% ${centerY}px`;
      afterimage.style.transform = '';
      afterimage.style.maskImage = '';
      animation = afterimage.animate([{ opacity: 1 }, { opacity: 0 }], { duration: DISSOLVE_MS, easing: 'ease-in-out' });
      startDistance = null;
    },
    followZoom(cameraDistance) {
      if (animation?.playState !== 'running') return;
      startDistance ??= cameraDistance;
      const scale = startDistance / cameraDistance;
      afterimage.style.transform = `scale(${scale})`;
      // the edges of a shrinking picture must not show
      const edge = Math.min(50, Math.max(0, 1 - scale) * 100);
      const stops = `transparent, #000 ${edge}%, #000 ${100 - edge}%, transparent`;
      afterimage.style.maskImage = edge
        ? `linear-gradient(90deg, ${stops}), linear-gradient(${stops})`
        : '';
    },
  };
}
