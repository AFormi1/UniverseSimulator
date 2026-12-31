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
  // what else is shown around it on request
  readonly companionIds: readonly string[];
  // y points from the target to the camera, right above the place of the user, -z is up in the picture
  frameAt(timeMs: number): Quaternion;
}
