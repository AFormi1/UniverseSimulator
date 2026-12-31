import type { PerspectiveCamera, Quaternion, Scene, Vector3 } from 'three';
import type { BackgroundView } from './background-view';
import type { Rate } from './clock';
import type { Place } from './place';
import type { FlightSpace } from './ship';

export interface FocusTarget {
  readonly id: string;
  readonly name: string;
  // what it is, in a word or two; the search finds it too
  readonly type: string;
  readonly color: string;
  readonly description: string;
  // small print, see Region
  readonly note?: string;
  // the smallest region it is shown in, however close the camera is; without it only the distance counts
  readonly regionId?: string;
  // it surrounds the middle of its level, so there is no single place to look around from
  readonly isAroundCenter?: boolean;
  // true distances would put it far out of reach
  readonly needsDefaultScale?: boolean;
  // a satellite so fast and so close to its planet that the view has to turn with it
  readonly isInLowOrbit?: boolean;
  // a landing site: it turns with the ground, and the view with it
  readonly isOnGround?: boolean;
  // what it circles or stands on
  readonly parentId?: string;
  // a space probe, which is not there otherwise
  readonly isOnlyInFlight?: boolean;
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

// how the background music sounds
export interface Mood {
  readonly rootHz: number;
  // semitones above the root that fit together
  readonly scale: readonly number[];
  // cutoff of the filter for the chords
  readonly brightnessHz: number;
  // average pause between two bell notes
  readonly bellSeconds: number;
}

// a part of space that can be shown as a whole
export interface Region {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  // in scene units at the default scale
  readonly radius: number;
  // direction the overview is seen from, where the usual one hides something
  readonly overviewAzimuth?: number;
  readonly facts: readonly Fact[];
  // small print: what is measured, what is made up and where it comes from
  readonly note?: string;
}

// where zooming on leads from one level to another
export interface Passage {
  readonly fromLevelId: string;
  // taken while the view is this large, in light-years from its middle to its edge
  readonly minLightYears: number;
  readonly maxLightYears: number;
  // has to be in the middle of the view, any place will do without it
  readonly aroundTargetId?: string;
  readonly toLevelId: string;
  // what is in the middle afterwards
  readonly toTargetId: string;
  readonly isInward: boolean;
}

// an entry of the region menu, which spans all levels
export interface RegionLink {
  // the one of the region, unless the entry leads to a target
  readonly id: string;
  readonly name: string;
  readonly levelId: string;
  readonly targetId?: string;
  // see FocusTarget, only where there is a word for it
  readonly type?: string;
}

// something the search finds, a region or an object of any level
export interface SearchEntry extends RegionLink {
  readonly color?: string;
  // the region it belongs to, empty for a region itself
  readonly parentName: string;
}

export interface TimeRange {
  readonly minMs: number;
  readonly maxMs: number;
}

export interface Timeline {
  readonly range: TimeRange;
  // from slow to fast, the first one is real time
  readonly rates: readonly Rate[];
  readonly initialRateIndex: number;
  // false when the times are too far apart for dates
  readonly hasCalendar: boolean;
  readonly moments: readonly Moment[];
  readonly note: string;
  describe(timeMs: number): { title: string; detail: string };
  findUpcomingMoments(timeMs: number): Moment[];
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
  // the object this one circles, its label comes first where both would overlap
  readonly parentTargetId?: string;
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
  // simulated seconds per real second, 0 while paused
  readonly timeRate: number;
  readonly deltaSeconds: number;
  readonly focusId: string;
  // false while the level is looked at as a whole
  readonly isTargetFocused: boolean;
  // the camera is in the middle of this body, which is not drawn then
  readonly insideTargetId: string | null;
  // see Level.horizonOf, null while the horizon is not shown
  readonly horizon: Quaternion | null;
  // see FlightPlayer.lookFrame, null while the camera is not on board of a probe
  readonly probeLookFrame: Quaternion | null;
  readonly isSkyMapShown: boolean;
  readonly isShipFlying: boolean;
  // the present moment behind other things
  readonly backgroundView: BackgroundView | null;
  // of the ship, has to stay visible
  readonly markedTargetId: string | null;
  readonly origin: Vector3;
  readonly camera: PerspectiveCamera;
  readonly cameraDistance: number;
}

export type Transition = (progress: number) => void;

export interface Level {
  readonly id: string;
  readonly viewLabel: string;
  readonly scene: Scene;
  readonly targets: readonly FocusTarget[];
  readonly homeTargetId: string;
  readonly regions: readonly Region[];
  readonly homeRegionId: string;
  readonly maxDistance: number;
  // constellations can be shown from within a body
  readonly hasSkyMap: boolean;
  // scales that can be switched on instead of the default one
  readonly scaleModes: readonly string[];
  readonly timeline: Timeline;
  readonly labels: readonly LevelLabel[];
  // only in levels where a ship can be flown
  readonly flightSpace?: FlightSpace;

  // Index into the rates of the timeline at which a target is good to watch, null stands for a whole region.
  rateIndexFor(targetId: string | null): number;
  updatePositions(timeMs: number): void;
  // makes a probe appear for its flight, null hides it; only in levels that have some
  showProbe?(targetId: string | null): void;
  // turns galactic directions into the scene: x to the galactic centre, y to the north pole of the galaxy
  galacticFrame(): Quaternion;
  // size of a view at the default scale, and the other way round
  lightYearsAt(radius: number): number;
  radiusAt(lightYears: number): number;
  // the point the camera follows, it may depend on how close the camera is
  anchorOf(targetId: string, cameraDistance: number): Vector3;
  radiusOf(targetId: string): number;
  // null when the rotation is not known
  rotationOf(targetId: string): Quaternion | null;
  // where to look first from a landing site, relative to its ground; only in levels with some
  firstLookFrom?(targetId: string): Vector3;
  // What the camera turns with while it circles a target this closely, null for the fixed stars. y points away from the
  // planet, -z along the flight of a satellite and to the north at a landing site. Only in levels with one of them.
  turningViewOf?(targetId: string, cameraDistance: number): Quaternion | null;
  // turns directions at the place, with x to the east and y up, into the scene; null where there is no such view
  horizonOf(targetId: string, place: Place, timeMs: number): Quaternion | null;
  closeUpPose(targetId: string, view: { azimuth: number; isNarrow: boolean; widthShare: number }): Pose;
  createScaleTransition(mode: number): Transition;
  createFlattenTransition(isFlat: boolean): Transition;
  updateObjects(frame: LevelFrame): void;
  // a null target stands for the region as a whole
  moodOf(targetId: string | null, regionId: string): Mood;
  factsOf(targetId: string, timeMs: number): Fact[];
  shortcutOf(targetId: string, timeMs: number): TimeShortcut | null;
}
