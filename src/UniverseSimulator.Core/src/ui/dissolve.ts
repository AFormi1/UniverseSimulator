import { query } from './dom';

const DISSOLVE_MS = 800;

// Returns a function that keeps the current picture on top and lets it fade away.
// The picture has to be drawn right before, a WebGL canvas forgets it afterwards.
export function createDissolve(source: HTMLCanvasElement): () => void {
  const afterimage = query<HTMLCanvasElement>('#afterimage');
  return () => {
    afterimage.width = source.width;
    afterimage.height = source.height;
    afterimage.getContext('2d')?.drawImage(source, 0, 0);
    afterimage.animate([{ opacity: 1 }, { opacity: 0 }], { duration: DISSOLVE_MS, easing: 'ease-in-out' });
  };
}
