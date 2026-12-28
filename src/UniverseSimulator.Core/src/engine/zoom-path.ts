// Zooms out, moves over and zooms in again so that the picture always seems to change at the same speed.
// From "Smooth and efficient zooming and panning", van Wijk and Nuij 2003.

// zooming alone, the logarithm of the view changes by this much per length
export const CURVATURE = Math.SQRT2;
// as a share of the view, below it the path only zooms
const MIN_MOVE = 1e-6;

export interface ZoomPath {
  // how far it feels, which is the same for each doubling of the view
  readonly length: number;
  // the share runs from 0 to 1, moved is the share of the distance
  at(share: number): { moved: number; viewHeight: number };
}

// all in the same unit
export function createZoomPath(distance: number, fromHeight: number, toHeight: number): ZoomPath {
  if (distance < MIN_MOVE * Math.min(fromHeight, toHeight)) {
    const growth = Math.log(toHeight / fromHeight);
    return {
      length: Math.abs(growth) / CURVATURE,
      at: (share) => ({ moved: share, viewHeight: fromHeight * Math.exp(growth * share) }),
    };
  }
  const bend = CURVATURE ** 2;
  const heightChange = toHeight ** 2 - fromHeight ** 2;
  const detour = (bend * distance) ** 2;
  const start = -Math.asinh((heightChange + detour) / (2 * fromHeight * bend * distance));
  const end = -Math.asinh((heightChange - detour) / (2 * toHeight * bend * distance));
  return {
    length: (end - start) / CURVATURE,
    at(share) {
      const position = start + (end - start) * share;
      const moved = (fromHeight / (bend * distance)) * (Math.cosh(start) * Math.tanh(position) - Math.sinh(start));
      return { moved, viewHeight: (fromHeight * Math.cosh(start)) / Math.cosh(position) };
    },
  };
}
