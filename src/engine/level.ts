import type { PerspectiveCamera, Scene, Vector3 } from 'three';

export interface FocusTarget {
  readonly id: string;
  readonly name: string;
  readonly color: string;
  readonly description: string;
}

export interface Moment {
  readonly timeMs: number;
  readonly title: string;
  // an empty id shows the whole level
  readonly targetId: string;
}

export interface Fact {
  readonly label: string;
  readonly value: string;
}

export interface TimeShortcut {
  readonly label: string;
  readonly timeMs: number;
}

export interface LevelAction {
  readonly label: string;
  readonly title: string;
  readonly message: string;
  readonly rateIndex: number;
  start(timeMs: number): void;
}

export interface TimeRange {
  readonly minMs: number;
  readonly maxMs: number;
}

export interface Pose {
  readonly distance: number;
  readonly polarAngle: number;
  readonly azimuth: number;
}

export interface LevelLabel {
  readonly text: string;
  readonly width: number;
  readonly targetId: string | null;
  readonly color?: string;
  readonly className?: string;
  // relative to the camera target
  readonly position: Vector3;
  // size of the labelled object, 0 for a label without one
  radius: number;
  isVisible: boolean;
}

export interface LevelFrame {
  readonly timeMs: number;
  readonly spinTimeMs: number;
  readonly deltaSeconds: number;
  readonly focusId: string;
  readonly isCardOpen: boolean;
  readonly origin: Vector3;
  readonly camera: PerspectiveCamera;
  readonly cameraDistance: number;
  notify(message: string): void;
}

export type Transition = (progress: number) => void;

export interface Level {
  readonly viewLabel: string;
  readonly scene: Scene;
  readonly targets: readonly FocusTarget[];
  readonly homeTargetId: string;
  readonly overviewRadius: number;
  readonly maxDistance: number;
  readonly scaleModes: readonly string[];
  readonly timeRange: TimeRange;
  readonly moments: readonly Moment[];
  readonly timeNote: string;
  readonly action: LevelAction;
  readonly labels: readonly LevelLabel[];

  findUpcomingMoments(timeMs: number): Moment[];
  updatePositions(timeMs: number): void;
  positionOf(targetId: string): Vector3;
  radiusOf(targetId: string): number;
  closeUpPose(targetId: string, view: { azimuth: number; isNarrow: boolean }): Pose;
  createScaleTransition(mode: number): Transition;
  createFlattenTransition(isFlat: boolean): Transition;
  updateObjects(frame: LevelFrame): void;
  factsOf(targetId: string, timeMs: number): Fact[];
  shortcutOf(targetId: string, timeMs: number): TimeShortcut | null;
  handleTimeJump(): void;
}
