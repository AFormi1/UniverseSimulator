import type { Quaternion } from 'three';

// a picture of the present moment for the background page
export interface BackgroundView {
  // null shows the whole level from above
  readonly target: BackgroundTarget | null;
  // names and a few lines of text
  readonly isInfoShown: boolean;
  describe(timeMs: number): readonly string[];
}

export interface BackgroundTarget {
  readonly id: string;
  // the place of the user is in the middle of the picture
  readonly hasPlaceMark: boolean;
  // y points from the target to the camera, -z is up in the picture
  frameAt(timeMs: number): Quaternion;
}
