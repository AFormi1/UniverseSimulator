import { Vector3, WebGLRenderTarget, type Quaternion, type WebGLRenderer } from 'three';
import {
  CameraRig,
  FLAT_POLAR_ANGLE,
  OVERVIEW_AZIMUTH,
  OVERVIEW_POLAR_ANGLE,
  type Ground,
  type TurningTarget,
} from './engine/camera-rig';
import type { BackgroundView } from './engine/background-view';
import { advanceTime, REAL_TIME, timeRate } from './engine/clock';
import { LabelLayer, type ScreenPoint } from './engine/labels';
import type { FocusTarget, Level, Passage, Pose, Region, RegionLink, SearchEntry, Timeline, Transition } from './engine/level';
import { createFlightPlayer, type FlightPlan, type FlightView } from './engine/flight';
import { createJourneyPlayer, type Journey } from './engine/journey';
import { prefersReducedMotion } from './engine/motion';
import { createMusic } from './engine/music';
import { findPassageRoute, gateTargetId } from './engine/passage-route';
import { savePlace } from './engine/place';
import { attachPointerInput } from './engine/pointer-input';
import { createRenderer, resizeRenderer } from './engine/renderer';
import { sharedUniforms } from './engine/shared-uniforms';
import { findGamepad } from './engine/ship-input';
import { createShipMode } from './engine/ship-mode';
import { createClock, createState, type AppState, type Clock, type LookMode } from './engine/state';
import { createBackgroundOverlay } from './ui/background-overlay';
import { createCreditsDialog, type Credit } from './ui/credits-dialog';
import { createDissolve } from './ui/dissolve';
import { createDock } from './ui/dock';
import { createFlightBar } from './ui/flight-bar';
import { createFlightDialog } from './ui/flight-dialog';
import { createFullPicture } from './ui/full-picture';
import { onClick, query } from './ui/dom';
import { createInfoCard } from './ui/info-card';
import { createJourneyBar } from './ui/journey-bar';
import { createJourneyDialog } from './ui/journey-dialog';
import { attachKeyboard } from './ui/keyboard';
import { createRoutePlanner } from './ui/route-planner';
import { createSearchDialog } from './ui/search-dialog';
import { createShipBar } from './ui/ship-bar';
import { createTimeDialog } from './ui/time-dialog';
import { showToast } from './ui/toast';
import { createTopBar } from './ui/top-bar';
import { createPlaceDialog } from './ui/place-dialog';
import { createWelcomeDialog } from './ui/welcome-dialog';
import { createViewpointBar } from './ui/viewpoint-bar';

const NARROW_WIDTH = 700;
const CARD_REFRESH_MS = 120;
const DEFAULT_SCALE_MODE = 0;
// steps of CALENDAR_RATES: 1 minute per second at first, 1 day per second at most
const SHIP_START_RATE_INDEX = 1;
const SHIP_MAX_RATE_INDEX = 4;
// directions seen from a planet are only right with true distances
const VIEWPOINT_SCALE_MODE = 1;
// from the ground the bodies have their true size too
const HORIZON_SCALE_MODE = 2;
const HORIZON_VIEW_HEIGHT = 0.4;
// from a satellite: forward along its flight and down to the horizon
const ORBIT_LOOK_DIRECTION = new Vector3(0, -0.4, -1).normalize();
// at true size the ground is so close to a satellite that this has to be drawn, in scene units
const ORBIT_NEAR = 1e-6;
// how far down the camera may go around a satellite and around a landing site
const MAX_ORBIT_POLAR_ANGLE = 1.9;
const MAX_GROUND_POLAR_ANGLE = 1.45;
// next to a space probe the enlarged planets help to find the way, on board everything has its true size
const FLIGHT_SCALE_MODES: Record<FlightView, number> = { outside: 1, onboard: 2 };
// 1 hour per second, a faster turning sky is hard to watch
const MAX_COROTATION_RATE_INDEX = 2;
// as long as the transition of #cv in styles.css
const LEVEL_FADE_MS = 450;
// how far the picture may be off the target of a passage, as a share of the camera distance
const MAX_PASSAGE_OFFSET = 0.2;
// the next level is loaded when the view has to grow this many times to get there
const PRELOAD_GROWTH = 2000;
// The target moves to the middle while zooming in, so the pointer is soon somewhere else. A hand is never quite still,
// up to this many pixels it still means the same target.
const APPROACH_TOLERANCE = 60;
// between the two taps of a double one, in pixels
const DOUBLE_TAP_MS = 400;
const DOUBLE_TAP_TOLERANCE = 30;
// between the controls at the top and a name below them
const LABEL_TOP_GAP = 16;
// how far a journey goes beyond the edge of a passage
const GATE_MARGIN = 1.02;
// how much the view may grow while a journey halts
const MAX_DRIFT_GROWTH = 1.6;
// 30 pictures per second are enough behind other things and spare the battery, a little less evens out the clock
const BACKGROUND_FRAME_MS = 30;
// how much further away the camera is there, because nobody can zoom out and a taskbar may cover the edge
const BACKGROUND_DISTANCE_GROWTH = 1.25;
// The present moment hardly changes, so after everything is loaded and in place the picture is drawn only once a second.
const QUIET_FRAME_MS = 1000;
const QUIET_AFTER_MS = 30e3;
// radius of the target there, as a share of half the narrower side of the screen, leaves room for the Moon beside the Earth
const BACKGROUND_TARGET_SHARE = 0.6;

export interface App {
  readonly state: AppState;
  readonly camera: CameraRig;
  readonly renderer: WebGLRenderer;
  goTo(targetId: string, options?: { card?: boolean }): void;
  openRegion(regionId: string): Promise<void>;
  lookAroundFrom(targetId: string): void;
  setScaleMode(mode: number): void;
  setDimension(dimension: AppState['dimension']): void;
  jumpTo(timeMs: number, targetId?: string): void;
  // closes what is open, false when there is nothing to go back from
  goBack(): boolean;
  frame(nowMs: number): void;
}

interface AppOptions {
  readonly regionLinks: readonly RegionLink[];
  readonly outermostRegionId: string;
  readonly credits: readonly Credit[];
  loadLevel(levelId: string): Promise<Level>;
  loadSearchEntries(): Promise<readonly SearchEntry[]>;
  loadJourneys(): Promise<readonly Journey[]>;
  loadFlights(): Promise<readonly FlightPlan[]>;
  // where the ship flies if the current level has no room for it
  readonly shipLevelId: string;
  readonly passages: readonly Passage[];
  // only the picture from above in 2D with its names, without sound, controls and any input
  readonly isBackground: boolean;
  // shows the present moment there instead of a region with its time running
  readonly backgroundView: BackgroundView | null;
}

function createRendererOrExplain(canvas: HTMLCanvasElement): WebGLRenderer {
  try {
    return createRenderer(canvas);
  } catch (error) {
    showToast('Dieser Browser unterstützt kein WebGL. Bitte einen aktuellen Browser verwenden.', 1e9);
    throw error;
  }
}

export function startApp(
  initialLevel: Level,
  { regionLinks, outermostRegionId, credits, passages, isBackground, backgroundView, shipLevelId, loadLevel, loadSearchEntries, loadJourneys, loadFlights }: AppOptions,
): App {
  let level = initialLevel;
  const canvas = query<HTMLCanvasElement>('#cv');
  const renderer = createRendererOrExplain(canvas);
  const dissolve = createDissolve(canvas);
  const state = createState(level);
  // levels with the same timeline go on where the other one stopped
  const clocks = new Map<Timeline, Clock>();
  const rig = new CameraRig();
  const music = createMusic(level.moodOf(null, state.regionId), !isBackground);
  let labels: LabelLayer;
  let isChangingLevel = false;
  // the last fade to another level
  let levelChange: Promise<unknown> = Promise.resolve();
  let preloadedLevelId: string | null = null;
  const preparedLevels = new Map<string, Promise<Level>>();
  // a flight has just ended, so a passage goes on with one
  let hasLanded = false;
  // the level at its end is still being loaded
  let pendingPassage: { readonly passage: Passage; readonly lightYears: number } | null = null;
  // size of the view in the previous frame, null after a jump
  let previousLightYears: number | null = null;
  let width = 1;
  let height = 1;
  let lastFrameMs = performance.now();
  let lastCardRefreshMs = 0;
  let labelTopInset = 0;
  // what zooming in leads to, see APPROACH_TOLERANCE
  let approach: (ScreenPoint & { targetId: string | null }) | null = null;
  let previousTap: (ScreenPoint & { readonly targetId: string; readonly timeMs: number }) | null = null;
  // restored when the camera leaves the inside of a body
  let outsideView: Pick<AppState, 'scaleMode' | 'dimension'> | null = null;
  // restored after a flight, with a probe or in the ship
  let stateBeforeFlight: (Clock & Pick<AppState, 'dimension' | 'scaleMode'>) | null = null;
  // suited the flight in the previous frame
  let flightPose: Pose | null = null;
  // when the background stops moving, see QUIET_FRAME_MS
  let quietFromMs = 0;

  let regionsBySize: Region[];

  const findRegion = (id: string, { regions } = level): Region => {
    const region = regions.find((candidate) => candidate.id === id);
    if (!region) throw new Error(`Unknown region: ${id}`);
    return region;
  };

  const overviewPose = (regionId: string, ofLevel = level): Pose => ({
    distance: rig.overviewDistance(findRegion(regionId, ofLevel).radius) * (isBackground ? BACKGROUND_DISTANCE_GROWTH : 1),
    polarAngle: OVERVIEW_POLAR_ANGLE,
    azimuth: findRegion(regionId, ofLevel).overviewAzimuth ?? OVERVIEW_AZIMUTH,
  });

  // The regions change halfway between their overviews. A focused target may belong to a larger one.
  function regionIdAt(distance: number, targetId = state.isTargetFocused ? state.focusId : null): string {
    const ownRegionId = targetId === null ? undefined : findTarget(targetId).regionId;
    if (state.scaleMode !== DEFAULT_SCALE_MODE) return ownRegionId ?? level.homeRegionId;
    const index = regionsBySize.findIndex((region, i) => {
      const next = regionsBySize[i + 1];
      return !next || distance < rig.overviewDistance(Math.sqrt(region.radius * next.radius));
    });
    const ownIndex = regionsBySize.findIndex(({ id }) => id === ownRegionId);
    return regionsBySize[Math.max(index, ownIndex)].id;
  }

  const hasTarget = (id: string): boolean => level.targets.some((target) => target.id === id);

  const findTarget = (id: string): FocusTarget => {
    const target = level.targets.find((candidate) => candidate.id === id);
    if (!target) throw new Error(`Unknown target: ${id}`);
    return target;
  };

  const canLookAroundFrom = (id: string): boolean => state.insideTargetId !== id && !findTarget(id).isAroundCenter;

  const focusAnchor = () => level.anchorOf(state.focusId, rig.isInside ? 0 : rig.distance);

  const targetPose = (id: string, ofLevel = level): Pose =>
    ofLevel.closeUpPose(id, { azimuth: rig.azimuth, isNarrow: width < NARROW_WIDTH, widthShare: rig.widthShare });

  // the region that shows a target from close by
  const regionIdOf = (targetId: string): string => regionIdAt(targetPose(targetId).distance, targetId);

  // false after zooming out from it to a larger region
  const isAtTarget = (): boolean => state.isTargetFocused && state.regionId === regionIdOf(state.focusId);

  function refreshLive(): void {
    dock.showTime(state.timeMs);
    flightBar.refresh(flightPlayer.state, level.timeline.describe(state.timeMs).title);
    refreshShipBar();
    if (state.card === 'target') {
      infoCard.showFacts(
        level.factsOf(state.cardTargetId, state.timeMs),
        level.shortcutOf(state.cardTargetId, state.timeMs),
      );
    } else if (state.card === 'region') {
      infoCard.showFacts(findRegion(state.regionId).facts, null);
    }
  }

  function refreshShipBar(): void {
    const { view, isSoundOn } = shipMode;
    const { label, secondsPerSecond } = level.timeline.rates[state.rateIndex] ?? REAL_TIME;
    const timeText = secondsPerSecond === REAL_TIME.secondsPerSecond ? label : `${label} pro Sekunde`;
    shipBar.refresh(view && { view, hasGamepad: findGamepad() !== null, isSoundOn, timeText });
  }

  function cardSubject(): FocusTarget | Region | null {
    if (state.card === 'region') return findRegion(state.regionId);
    if (state.card === 'target') return findTarget(state.cardTargetId);
    return null;
  }

  function refresh(): void {
    topBar.refresh(state);
    dock.refresh(state, isAtTarget());
    infoCard.show(cardSubject());
    const isFocused = state.isTargetFocused && state.focusId === state.cardTargetId;
    infoCard.showActions(
      state.card === 'target' && !flightPlayer.state && !shipMode.view
        ? { canFly: !isFocused || state.insideTargetId !== null, canLookAround: canLookAroundFrom(state.cardTargetId) }
        : null,
    );
    viewpointBar.refresh(
      state.insideTargetId === null || flightPlayer.state
        ? null
        : {
            name: findTarget(state.insideTargetId).name,
            place: findTarget(state.insideTargetId).isOnGround ? null : state.place,
            lookMode: state.lookMode,
            canCorotate:
              !findTarget(state.insideTargetId).isOnGround && level.rotationOf(state.insideTargetId) !== null,
            hasSky:
              !findTarget(state.insideTargetId).isOnGround &&
              level.horizonOf(state.insideTargetId, state.place, state.timeMs) !== null,
            hasSkyMap: level.hasSkyMap,
            isSkyMapShown: state.isSkyMapShown,
          },
    );
    music.setMood(level.moodOf(state.isTargetFocused ? state.focusId : null, state.regionId));
    refreshLive();
  }

  const poseInDimension = (pose: Pose): Pose =>
    state.dimension === 2 ? { distance: pose.distance, polarAngle: FLAT_POLAR_ANGLE, azimuth: 0 } : pose;

  function flyTo(pose: Pose, onLanded?: () => void): void {
    approach = null;
    rig.flyTo(poseInDimension(pose), onLanded);
  }

  // resolves on landing
  function travelToPose(pose: Pose, followingLength = 0): Promise<void> {
    approach = null;
    // the view would end up in the next level once the journey is over
    const canDriftOutward = !passagesAt(level.lightYearsAt(rig.viewRadiusAt(pose.distance * MAX_DRIFT_GROWTH))).some(
      ({ isInward }) => !isInward,
    );
    return new Promise((resolve) =>
      rig.travelTo(poseInDimension(pose), focusAnchor(), { followingLength, canDriftOutward }, resolve),
    );
  }

  function showInstantly({ scaleMode, dimension }: Pick<AppState, 'scaleMode' | 'dimension'>): void {
    rig.finishTransition();
    state.scaleMode = scaleMode;
    state.dimension = dimension;
    level.createScaleTransition(scaleMode)(1);
    level.createFlattenTransition(dimension === 2)(1);
    level.updatePositions(state.timeMs);
  }

  // puts the camera right outside the body it was in
  function resetViewpoint(): void {
    if (!outsideView) return;
    showInstantly(outsideView);
    outsideView = null;
    state.insideTargetId = null;
    state.lookMode = 'stars';
    rig.leaveInside();
    rig.distance = level.radiusOf(state.focusId) * 1.5;
  }

  function enterViewpoint(targetId: string): void {
    outsideView = { scaleMode: state.scaleMode, dimension: state.dimension };
    const { isInLowOrbit, isOnGround } = findTarget(targetId);
    const scaleMode = isInLowOrbit || isOnGround ? HORIZON_SCALE_MODE : state.scaleMode || VIEWPOINT_SCALE_MODE;
    showInstantly({ scaleMode, dimension: 3 });
    state.insideTargetId = targetId;
    state.card = null;
    const lookDirection = initialLookDirection(targetId);
    rig.enterInside(lookDirection, isInLowOrbit ? ORBIT_NEAR : undefined);
    if (isInLowOrbit || isOnGround) {
      state.lookMode = isOnGround ? 'horizon' : 'body';
      rig.setLookFrame(lookFrame());
      rig.setLookDirection(lookDirection);
    }
    rig.follow(focusAnchor(), 0);
    refresh();
  }

  // relative to what the view turns with
  function initialLookDirection(targetId: string): Vector3 {
    const { isInLowOrbit, isOnGround } = findTarget(targetId);
    if (isInLowOrbit) return ORBIT_LOOK_DIRECTION;
    if (isOnGround && level.firstLookFrom) return level.firstLookFrom(targetId);
    const direction = level.anchorOf(level.homeTargetId, 0).clone().sub(level.anchorOf(targetId, 0));
    return direction.lengthSq() ? direction.normalize() : new Vector3(1, 0, 0);
  }

  // the view of the flight, also after the user has changed it on the way
  function showFlight(plan: FlightPlan, view: FlightView): void {
    renderer.render(level.scene, rig.camera);
    dissolve.start(rig.screenCenterY);
    if (rig.isInside) rig.leaveInside();
    rig.finishFlight();
    approach = null;
    followFlightTime();
    showInstantly({ scaleMode: FLIGHT_SCALE_MODES[view], dimension: 3 });
    state.focusId = plan.targetId;
    state.isTargetFocused = true;
    state.insideTargetId = view === 'onboard' ? plan.targetId : null;
    rig.pan.set(0, 0, 0);
    rig.centerOn(focusAnchor());
    if (view === 'onboard') {
      const lookFrame = flightLookFrame();
      rig.enterInside(new Vector3(0, 0, -1).applyQuaternion(lookFrame));
      rig.setLookFrame(lookFrame);
    } else {
      const pose = targetPose(plan.targetId);
      flightPose = pose;
      Object.assign(rig, pose);
    }
    refresh();
  }

  function followFlightTime(): void {
    if (flightPlayer.state) state.timeMs = flightPlayer.state.timeMs;
  }

  const flightLookFrame = (): Quaternion => flightPlayer.lookFrame((id) => level.anchorOf(id, 0));

  // false when a change is already running
  async function goToLevel(levelId: string): Promise<boolean> {
    if (levelId === level.id) return true;
    const change = changeLevel(levelId);
    levelChange = change.catch(() => {});
    return change;
  }

  async function startFlight(plan: FlightPlan, view: FlightView): Promise<void> {
    journeyPlayer.end();
    await levelChange;
    if (!(await goToLevel(plan.levelId))) return;
    resetViewpoint();
    const { timeMs, isPlaying, rateIndex, dimension } = state;
    stateBeforeFlight = { timeMs, isPlaying, rateIndex, dimension, scaleMode: DEFAULT_SCALE_MODE };
    level.showProbe?.(plan.targetId);
    flightPlayer.start(plan, view);
    document.body.classList.add('in-flight');
    state.lookMode = 'stars';
    state.card = 'target';
    state.cardTargetId = plan.targetId;
    showFlight(plan, view);
    resize();
  }

  // the ship starts where the camera would be after flying to the target
  async function startShip(): Promise<void> {
    journeyPlayer.end();
    await levelChange;
    if (!level.flightSpace && !(await goToLevel(shipLevelId))) return;
    const space = level.flightSpace;
    if (!space || stateBeforeFlight) return;
    resetViewpoint();
    const { timeMs, isPlaying, rateIndex, dimension, scaleMode } = state;
    stateBeforeFlight = { timeMs, isPlaying, rateIndex, dimension, scaleMode };
    renderer.render(level.scene, rig.camera);
    dissolve.start(rig.screenCenterY);
    rig.finishFlight();
    approach = null;
    showInstantly({ scaleMode: space.scaleMode, dimension: 3 });
    const focus = findTarget(state.focusId);
    const nearId = isTurning(focus) ? focus.parentId : focus.id;
    const canStartThere = state.isTargetFocused && space.findObstacles().some(({ id }) => id === nearId);
    const targetId = canStartThere && nearId !== undefined ? nearId : space.startTargetId;
    const { distance, polarAngle, azimuth } = targetPose(targetId);
    const offset = new Vector3().setFromSphericalCoords(distance, polarAngle, azimuth);
    shipMode.start({
      scene: level.scene,
      space,
      position: level.anchorOf(targetId, 0).clone().add(offset),
      direction: offset.clone().normalize().negate(),
    });
    document.body.classList.add('in-flight');
    Object.assign(state, {
      isPlaying: true,
      rateIndex: SHIP_START_RATE_INDEX,
      focusId: level.homeTargetId,
      isTargetFocused: false,
      regionId: level.homeRegionId,
      card: null,
    } satisfies Partial<AppState>);
    refresh();
    resize();
  }

  // leaves the camera at the overview
  function endFlight(): void {
    if (!stateBeforeFlight) return;
    const { dimension, scaleMode, ...clock } = stateBeforeFlight;
    stateBeforeFlight = null;
    renderer.render(level.scene, rig.camera);
    dissolve.start(rig.screenCenterY);
    if (rig.isInside) rig.leaveInside();
    if (shipMode.view) rig.leaveFreeView();
    shipMode.end();
    flightPlayer.end();
    level.showProbe?.(null);
    document.body.classList.remove('in-flight');
    Object.assign(state, {
      ...clock,
      insideTargetId: null,
      focusId: level.homeTargetId,
      isTargetFocused: false,
      regionId: level.homeRegionId,
      card: null,
    } satisfies Partial<AppState>);
    showInstantly({ scaleMode, dimension });
    rig.pan.set(0, 0, 0);
    rig.centerOn(focusAnchor());
    Object.assign(rig, poseInDimension(overviewPose(level.homeRegionId)));
    refresh();
    resize();
  }

  // The camera keeps the probe and the nearest planet in the picture, both seen from their lit side. What the user has
  // zoomed and turned stays on top of that.
  function followFlight(deltaSeconds: number): void {
    flightPlayer.advance(deltaSeconds);
    followFlightTime();
    level.updatePositions(state.timeMs);
    if (rig.isInside || !flightPose) return;
    const pose = targetPose(state.focusId);
    const growth = pose.distance / flightPose.distance;
    rig.pan.multiplyScalar(growth);
    rig.distance *= growth;
    rig.azimuth += pose.azimuth - flightPose.azimuth;
    flightPose = pose;
  }

  // flies to the body and then into it
  function lookAroundFrom(targetId: string): void {
    endFlight();
    journeyPlayer.pause();
    resetViewpoint();
    rig.finishTransition();
    state.focusId = targetId;
    state.isTargetFocused = true;
    state.card = null;
    level.updatePositions(state.timeMs);
    state.regionId = regionIdOf(targetId);
    limitRateFor(targetId);
    // comes in from the far side, so that the view already points to the middle of the level
    const { x, y, z } = initialLookDirection(targetId);
    const maxPolarAngle = findTarget(targetId).isOnGround ? MAX_GROUND_POLAR_ANGLE : Math.PI;
    const polarAngle = Math.min(maxPolarAngle, Math.acos(-y));
    const pose = { distance: level.radiusOf(targetId) * 1.05, polarAngle, azimuth: Math.atan2(-x, -z) };
    flyTo(pose, () => enterViewpoint(targetId));
    refresh();
  }

  function leaveViewpoint(): void {
    if (state.insideTargetId !== null) goTo(state.insideTargetId, { card: true });
  }

  function turningView(): TurningTarget | null {
    if (backgroundView?.target) {
      const { id, frameAt } = backgroundView.target;
      return { id, rotation: frameAt(state.timeMs), maxPolarAngle: Math.PI };
    }
    const { id, isOnGround } = findTarget(state.focusId);
    // in 2D a landing site is seen from straight above, the other targets from the north
    if (rig.isInside || (state.dimension === 2 && !isOnGround)) return null;
    const rotation = level.turningViewOf?.(id, rig.distance);
    return rotation ? { id, rotation, maxPolarAngle: isOnGround ? MAX_GROUND_POLAR_ANGLE : MAX_ORBIT_POLAR_ANGLE } : null;
  }

  function lookFrame(): Quaternion | null {
    if (state.insideTargetId === null || state.lookMode === 'stars') return null;
    if (state.lookMode === 'body') return level.rotationOf(state.insideTargetId);
    return level.horizonOf(state.insideTargetId, state.place, state.timeMs);
  }

  function toggleLookMode(mode: LookMode): void {
    if (state.insideTargetId === null) return;
    const previousMode = state.lookMode;
    state.lookMode = mode === previousMode ? 'stars' : mode;
    if (state.lookMode === 'horizon') {
      showInstantly({ scaleMode: HORIZON_SCALE_MODE, dimension: 3 });
      state.isSkyMapShown = true;
    } else if (previousMode === 'horizon') showInstantly({ scaleMode: VIEWPOINT_SCALE_MODE, dimension: 3 });
    rig.setLookFrame(lookFrame());
    // to where the Sun, the Moon and the planets are highest
    if (state.lookMode === 'horizon') {
      rig.setLookDirection(new Vector3(0, HORIZON_VIEW_HEIGHT, state.place.latitudeDeg < 0 ? -1 : 1).normalize());
    }
    if (state.lookMode !== 'stars') limitRate(MAX_COROTATION_RATE_INDEX);
    refresh();
  }

  function limitRate(maxIndex: number): void {
    if (Math.abs(state.rateIndex) <= maxIndex) return;
    state.rateIndex = Math.sign(state.rateIndex) * maxIndex;
    showToast(`Tempo auf ${level.timeline.rates[maxIndex].label} pro Sekunde gesenkt`);
  }

  const isTurning = ({ isInLowOrbit, isOnGround }: FocusTarget): boolean => !!(isInLowOrbit || isOnGround);

  function groundBelow(): Ground | null {
    const { parentId } = findTarget(state.focusId);
    return parentId === undefined ? null : { center: level.anchorOf(parentId, 0), radius: level.radiusOf(parentId) };
  }

  // the view would race around the planet together with the target
  function limitRateFor(targetId: string): void {
    if (isTurning(findTarget(targetId))) limitRate(level.rateIndexFor(targetId));
  }

  function flyToRegion(regionId: string): void {
    resetViewpoint();
    rig.finishTransition();
    state.focusId = level.homeTargetId;
    state.isTargetFocused = false;
    state.regionId = regionId;
    state.card = null;
    flyTo(overviewPose(regionId));
    refresh();
  }

  // flies to the overview of a region at the default scale, the only one that fits all regions
  function showRegion(regionId: string, options: { card?: boolean } = {}): void {
    flyToRegion(regionId);
    if (state.scaleMode !== DEFAULT_SCALE_MODE) {
      state.scaleMode = DEFAULT_SCALE_MODE;
      rig.startTransition(level.createScaleTransition(DEFAULT_SCALE_MODE));
    }
    if (options.card) state.card = 'region';
    refresh();
  }

  // the state of the previous level means nothing in the new one, only the dimension stays
  function showLevel(newLevel: Level): void {
    resetViewpoint();
    rig.finishTransition();
    approach = null;
    const { timeMs, isPlaying, rateIndex } = state;
    clocks.set(level.timeline, { timeMs, isPlaying, rateIndex });
    // a journey neither starts nor stops the time
    const isPlayingNext = journeyPlayer.isRunning ? { isPlaying } : {};
    level = newLevel;
    Object.assign(state, {
      ...(clocks.get(level.timeline) ?? createClock(level.timeline)),
      ...isPlayingNext,
      focusId: level.homeTargetId,
      cardTargetId: level.homeTargetId,
      isTargetFocused: false,
      regionId: level.homeRegionId,
      card: null,
    } satisfies Partial<AppState>);
    regionsBySize = [...level.regions].sort((a, b) => a.radius - b.radius);
    canvas.setAttribute('aria-label', level.viewLabel);
    const labelContainer = query('#labels');
    labelContainer.replaceChildren();
    labels = new LabelLayer(labelContainer, level.labels);
    topBar.showLevel(level);
    dock.showLevel(level);
    timeDialog.showTimeline(level.timeline);
    showInstantly({ scaleMode: DEFAULT_SCALE_MODE, dimension: state.dimension });
    resize();
    // starts further out than the overview and flies in
    rig.distance = rig.overviewDistance(findRegion(level.homeRegionId).radius) * (prefersReducedMotion ? 1 : 1.9);
    rig.pan.set(0, 0, 0);
    rig.centerOn(focusAnchor());
  }

  // goes on in another level with the same view of the sky, as if both were one
  function continueIn(newLevel: Level, { toTargetId, isInward }: Passage): void {
    renderer.render(level.scene, rig.camera);
    dissolve.start(rig.screenCenterY);
    const orientation = level.galacticFrame().clone().invert().multiply(rig.camera.quaternion);
    const lightYears = level.lightYearsAt(rig.viewRadius);
    const isCardOpen = state.card !== null;
    showLevel(newLevel);
    state.focusId = toTargetId;
    state.isTargetFocused = toTargetId !== level.homeTargetId;
    const viewRadius = level.radiusAt(lightYears);
    if (state.dimension === 2) rig.viewRadius = viewRadius;
    else {
      const largerRegion =
        regionsBySize.find(({ radius }) => radius > viewRadius) ?? regionsBySize[regionsBySize.length - 1];
      const nextRegion = isInward ? findRegion(level.homeRegionId) : largerRegion;
      rig.takeOver(orientation.premultiply(level.galacticFrame()), viewRadius, rig.overviewDistance(nextRegion.radius));
    }
    rig.centerOn(focusAnchor());
    state.regionId = regionIdAt(rig.distance);
    state.card = isCardOpen ? 'region' : null;
    refresh();
  }

  // a journey changes the level by itself
  const canTakePassage = (): boolean =>
    !journeyPlayer.isRunning && !rig.isFlying && !rig.isInside && !shipMode.view && state.scaleMode === DEFAULT_SCALE_MODE;

  const passagesAt = (lightYears: number): Passage[] =>
    passages.filter(
      ({ fromLevelId, minLightYears, maxLightYears }) =>
        fromLevelId === level.id && lightYears >= minLightYears && lightYears < maxLightYears,
    );

  function findPassage(lightYears: number): Passage | null {
    if (!canTakePassage()) return null;
    const isInTheMiddle = (targetId: string): boolean =>
      rig.origin.distanceTo(level.anchorOf(targetId, rig.distance)) < rig.distance * MAX_PASSAGE_OFFSET;
    const passage = passagesAt(lightYears).find(
      ({ aroundTargetId }) => aroundTargetId === undefined || isInTheMiddle(aroundTargetId),
    );
    return passage ?? null;
  }

  // Just inside the passage that was entered since the previous frame. Zooming fast could skip it otherwise.
  function findEntrance(lightYears: number): number | null {
    const from = previousLightYears;
    if (from === null) return null;
    for (const { fromLevelId, isInward, minLightYears, maxLightYears } of passages) {
      if (fromLevelId !== level.id) continue;
      if (isInward && from >= maxLightYears && lightYears < maxLightYears) return maxLightYears * 0.999;
      if (!isInward && from < minLightYears && lightYears >= minLightYears) return minLightYears * 1.001;
    }
    return null;
  }

  async function takePassage(passage: Passage): Promise<void> {
    const continuesFlight = hasLanded && passage.isInward;
    isChangingLevel = true;
    try {
      const newLevel = await loadLevel(passage.toLevelId);
      // the user may have turned back in the meantime
      if (findPassage(level.lightYearsAt(rig.viewRadius)) !== passage) return;
      continueIn(newLevel, passage);
      if (continuesFlight) flyTo(overviewPose(level.homeRegionId));
    } catch (error) {
      showToast('Hier geht es gerade nicht weiter. Bitte noch einmal versuchen.');
      // away from the passage, otherwise the next frame would try again
      rig.zoom(passage.isInward ? 1.5 : 1 / 1.5);
      console.error(error);
    } finally {
      isChangingLevel = false;
      pendingPassage = null;
      previousLightYears = null;
    }
  }

  // Loads a level and gets its shaders and data onto the graphics card, so that the first picture of it does not stall.
  async function buildPreparedLevel(levelId: string): Promise<Level> {
    const newLevel = await loadLevel(levelId);
    await renderer.compileAsync(newLevel.scene, rig.camera);
    const target = new WebGLRenderTarget(1, 1);
    renderer.setRenderTarget(target);
    renderer.render(newLevel.scene, rig.camera);
    renderer.setRenderTarget(null);
    target.dispose();
    return newLevel;
  }

  function prepareLevel(levelId: string): Promise<Level> {
    const known = preparedLevels.get(levelId);
    if (known) return known;
    const prepared = buildPreparedLevel(levelId);
    preparedLevels.set(levelId, prepared);
    // the next call tries again
    prepared.catch(() => preparedLevels.delete(levelId));
    return prepared;
  }

  function preloadNextLevel(lightYears: number): void {
    const levelId = passagesAt(lightYears * PRELOAD_GROWTH)[0]?.toLevelId;
    if (!levelId || levelId === preloadedLevelId) return;
    preloadedLevelId = levelId;
    // an error shows up when the level is really needed
    prepareLevel(levelId).catch(() => (preloadedLevelId = null));
  }

  // zooming on leads from one level to the next
  function followLevel(): void {
    const lightYears = level.lightYearsAt(rig.viewRadius);
    if (pendingPassage) {
      // turning back is possible, going on is not
      const { passage, lightYears: held } = pendingPassage;
      if (passage.isInward ? lightYears < held : lightYears > held) rig.viewRadius = level.radiusAt(held);
      return;
    }
    if (isChangingLevel || !canTakePassage()) {
      previousLightYears = null;
      return;
    }
    const entrance = findEntrance(lightYears) ?? lightYears;
    const passage = findPassage(entrance);
    previousLightYears = lightYears;
    if (passage) {
      rig.viewRadius = level.radiusAt(entrance);
      pendingPassage = { passage, lightYears: entrance };
      void takePassage(passage);
    } else preloadNextLevel(lightYears);
  }

  // fades to another level, false when a change is already running
  async function changeLevel(levelId: string): Promise<boolean> {
    if (isChangingLevel) return false;
    isChangingLevel = true;
    document.body.classList.add('changing-level');
    try {
      const fade = new Promise((resolve) => setTimeout(resolve, LEVEL_FADE_MS));
      const [newLevel] = await Promise.all([loadLevel(levelId), fade]);
      showLevel(newLevel);
      return true;
    } catch (error) {
      showToast('Dieser Bereich konnte nicht geladen werden. Bitte noch einmal versuchen.');
      throw error;
    } finally {
      isChangingLevel = false;
      document.body.classList.remove('changing-level');
    }
  }

  async function openRegion(regionId: string, options?: { card?: boolean }): Promise<void> {
    const link = regionLinks.find((candidate) => candidate.id === regionId);
    if (!link) throw new Error(`Unknown region: ${regionId}`);
    await openLink(link, options);
  }

  // shows a region or a target, which may belong to another level
  async function openLink(link: RegionLink, options: { card?: boolean } = { card: true }): Promise<void> {
    endFlight();
    journeyPlayer.pause();
    if (!(await goToLevel(link.levelId))) return;
    if (link.targetId) goTo(link.targetId, options);
    else showRegion(link.id, options);
  }

  // of the way from a passage to a stop in the level behind it
  function lengthFromGate(
    nextLevel: Level,
    { toTargetId }: Passage,
    lightYears: number,
    targetId: string | undefined,
    regionId: string,
  ): number {
    const isRegionThere = nextLevel.regions.some(({ id }) => id === regionId);
    const pose = targetId
      ? targetPose(targetId, nextLevel)
      : overviewPose(isRegionThere ? regionId : nextLevel.homeRegionId, nextLevel);
    const moved = nextLevel
      .anchorOf(toTargetId, 0)
      .distanceTo(nextLevel.anchorOf(targetId ?? nextLevel.homeTargetId, 0));
    return rig.travelPath(moved, rig.distanceFor(nextLevel.radiusAt(lightYears)), pose.distance).length;
  }

  // Flies to a stop of a journey, through other levels where needed. Goes no further once it is not current any more.
  async function travelTo(stop: SearchEntry, isCurrent: () => boolean): Promise<void> {
    endFlight();
    await levelChange;
    if (!isCurrent()) return;
    // a target with a level of its own is shown there
    const inside = passages.find(
      ({ fromLevelId, aroundTargetId, isInward }) =>
        isInward && fromLevelId === stop.levelId && aroundTargetId === stop.targetId,
    );
    const route = findPassageRoute(passages, level.id, inside?.toLevelId ?? stop.levelId);
    const nextLevels = await Promise.all(route.map(({ toLevelId }) => prepareLevel(toLevelId)));
    if (!isCurrent()) return;
    const targetId = inside ? undefined : stop.targetId;
    resetViewpoint();
    // the only scale that leads from level to level
    showInstantly({ scaleMode: DEFAULT_SCALE_MODE, dimension: state.dimension });
    state.card = null;
    for (const [index, passage] of route.entries()) {
      state.focusId = gateTargetId(passages, passage);
      state.isTargetFocused = false;
      refresh();
      const lightYears = passage.isInward ? passage.maxLightYears / GATE_MARGIN : passage.minLightYears * GATE_MARGIN;
      const { polarAngle, azimuth } = rig;
      const distance = rig.distanceFor(level.radiusAt(lightYears));
      const nextLevel = nextLevels[index];
      // it has to slow down early if the rest of the way is short
      const followingLength =
        index + 1 < route.length ? Infinity : lengthFromGate(nextLevel, passage, lightYears, targetId, stop.id);
      await travelToPose({ distance, polarAngle, azimuth }, followingLength);
      if (!isCurrent()) return;
      continueIn(nextLevel, passage);
    }
    const regionId = targetId ? regionIdOf(targetId) : inside ? level.homeRegionId : stop.id;
    state.focusId = targetId ?? level.homeTargetId;
    state.isTargetFocused = targetId !== undefined;
    state.regionId = regionId;
    state.rateIndex = Math.sign(state.rateIndex || 1) * level.rateIndexFor(targetId ?? null);
    refresh();
    await travelToPose(targetId ? targetPose(targetId) : overviewPose(regionId));
    if (!isCurrent()) return;
    state.card = targetId ? 'target' : 'region';
    state.cardTargetId = state.focusId;
    refresh();
  }

  // zooming in or out leads from one region to the next
  function followRegion(): void {
    if (rig.isFlying || journeyPlayer.isRunning || flightPlayer.state || shipMode.view) return;
    const regionId = regionIdAt(rig.distance);
    if (regionId === state.regionId) return;
    state.regionId = regionId;
    if (state.card) {
      state.card = isAtTarget() ? 'target' : 'region';
      state.cardTargetId = state.focusId;
    }
    refresh();
  }

  // an unknown id or the home target without a card shows the overview
  function goTo(targetId: string, options: { card?: boolean } = {}): void {
    endFlight();
    journeyPlayer.pause();
    if (!hasTarget(targetId) || (targetId === level.homeTargetId && !options.card)) {
      flyToRegion(level.homeRegionId);
      return;
    }
    resetViewpoint();
    rig.finishTransition();
    if (findTarget(targetId).needsDefaultScale && state.scaleMode !== DEFAULT_SCALE_MODE) {
      showInstantly({ scaleMode: DEFAULT_SCALE_MODE, dimension: state.dimension });
    }
    state.focusId = targetId;
    state.isTargetFocused = true;
    state.card = 'target';
    state.cardTargetId = targetId;
    level.updatePositions(state.timeMs);
    state.regionId = regionIdOf(targetId);
    limitRateFor(targetId);
    flyTo(targetPose(targetId));
    refresh();
  }

  // completes a running transition and flight at once
  function land(): void {
    rig.finishTransition();
    level.updatePositions(state.timeMs);
    rig.finishFlight();
  }

  function pointedTargetId(pointer: ScreenPoint): string | null {
    const isSameTarget =
      approach !== null &&
      // on the way to the selected target nothing that passes below the pointer gets in between
      (approach.targetId !== null || state.card === 'target') &&
      Math.hypot(approach.x - pointer.x, approach.y - pointer.y) < APPROACH_TOLERANCE;
    if (!approach || !isSameTarget) {
      approach = { ...pointer, targetId: labels.pick(pointer.x, pointer.y) };
    }
    return approach.targetId;
  }

  // zooming in leads to the object under the pointer or else to the selected one
  function zoom(factor: number, pointer?: ScreenPoint): void {
    if (shipMode.view) return;
    journeyPlayer.pause();
    if (factor >= 1 || rig.isInside || flightPlayer.state) {
      approach = null;
      rig.zoom(factor);
      return;
    }
    const selectedId = state.card === 'target' ? state.cardTargetId : null;
    const targetId = (pointer && pointedTargetId(pointer)) ?? selectedId;
    if (targetId === null) {
      rig.zoom(factor);
      return;
    }
    if (targetId !== state.focusId) {
      rig.cancelFlight(focusAnchor());
      state.focusId = targetId;
      state.isTargetFocused = true;
      rig.retarget(focusAnchor());
      limitRateFor(targetId);
      refresh();
    }
    rig.zoomToTarget(factor);
  }

  function showInfo(targetId: string): void {
    approach = null;
    state.card = 'target';
    state.cardTargetId = targetId;
    refresh();
  }

  // The first tap already opens the card, which may move the picture, so the second one counts for the same object.
  function tapObject(x: number, y: number): void {
    const timeMs = performance.now();
    if (
      previousTap &&
      timeMs - previousTap.timeMs < DOUBLE_TAP_MS &&
      Math.hypot(previousTap.x - x, previousTap.y - y) < DOUBLE_TAP_TOLERANCE
    ) {
      goTo(previousTap.targetId, { card: true });
      previousTap = null;
      return;
    }
    const targetId = labels.pick(x, y);
    previousTap = targetId === null ? null : { x, y, targetId, timeMs };
    if (targetId !== null) showInfo(targetId);
  }

  function setScaleMode(requestedMode: number): void {
    endFlight();
    journeyPlayer.pause();
    const mode = requestedMode || (state.insideTargetId === null ? DEFAULT_SCALE_MODE : VIEWPOINT_SCALE_MODE);
    const isFocusLost = state.isTargetFocused && findTarget(state.focusId).needsDefaultScale;
    if (state.regionId !== level.homeRegionId || isFocusLost) {
      // only the home region exists at the other scales
      flyToRegion(level.homeRegionId);
      state.scaleMode = mode;
      rig.startTransition(level.createScaleTransition(mode));
      refresh();
      return;
    }
    land();
    state.scaleMode = mode;
    const focusId = state.focusId;
    const rescale = level.createScaleTransition(mode);
    let radius = level.radiusOf(focusId);
    rig.startTransition((progress) => {
      rescale(progress);
      // a focused object keeps its size on screen
      const newRadius = level.radiusOf(focusId);
      if (state.isTargetFocused) rig.distance *= newRadius / radius;
      radius = newRadius;
    });
    refresh();
  }

  function setDimension(dimension: AppState['dimension']): void {
    // looking around only makes sense in 3D
    if (dimension === 2) leaveViewpoint();
    if (dimension === state.dimension) return;
    endFlight();
    journeyPlayer.pause();
    state.dimension = dimension;
    const isFlat = dimension === 2;
    // starts from the values before a running transition gets completed
    const { polarAngle, azimuth } = rig;
    const flatten = level.createFlattenTransition(isFlat);
    land();
    rig.polarAngle = polarAngle;
    rig.azimuth = azimuth;

    let turn: Transition;
    if (isFlat) turn = rig.createTurn(FLAT_POLAR_ANGLE, 0);
    else if (state.isTargetFocused) {
      const pose = targetPose(state.focusId);
      turn = rig.createTurn(pose.polarAngle, pose.azimuth);
    } else {
      const pose = overviewPose(state.regionId);
      turn = rig.createTurn(pose.polarAngle, pose.azimuth);
    }

    const panHeight = rig.pan.y;
    rig.startTransition((progress) => {
      flatten(progress);
      turn(progress);
      // keeps the point looked at in the middle while everything sinks into the plane
      if (isFlat) rig.pan.y = panHeight * (1 - progress);
    });
    refresh();
  }

  function jumpTo(timeMs: number, targetId?: string): void {
    endFlight();
    const { minMs, maxMs } = level.timeline.range;
    state.timeMs = Math.min(maxMs, Math.max(minMs, timeMs));
    state.isPlaying = false;
    timeDialog.close();
    if (targetId !== undefined) goTo(targetId, { card: true });
    refresh();
  }

  function circleFocus(deltaSeconds: number, frameOfView: Quaternion | null): void {
    const wasFlying = rig.isFlying;
    const ground = groundBelow();
    rig.follow(focusAnchor(), deltaSeconds, ground);
    hasLanded = wasFlying && !rig.isFlying;
    const minDistance = rig.isFlying ? 1e-12 : level.radiusOf(state.focusId) * 1.5;
    if (frameOfView) rig.updateLookFrame(frameOfView);
    rig.turnWith(turningView(), deltaSeconds);
    rig.update(deltaSeconds, minDistance, level.maxDistance, ground);
  }

  function frame(nowMs: number): void {
    const deltaSeconds = Math.max(0, Math.min(0.1, (nowMs - lastFrameMs) / 1e3));
    lastFrameMs = nowMs;
    if (backgroundView) state.timeMs = Date.now();
    else if (flightPlayer.state) followFlight(deltaSeconds);
    else if (advanceTime(state, deltaSeconds, level.timeline)) {
      // the scene still shows the end, which fades into the start
      renderer.render(level.scene, rig.camera);
      dissolve.start(rig.screenCenterY);
    }
    rig.advanceTransition(nowMs);
    level.updatePositions(state.timeMs);
    if (backgroundView?.target) rig.viewRadius = level.radiusOf(state.focusId) / BACKGROUND_TARGET_SHARE;
    const flight = flightPlayer.state;
    const probeLookFrame = flight && rig.isInside ? flightLookFrame() : null;
    const frameOfView = probeLookFrame ?? lookFrame();
    const shipView = shipMode.advance(deltaSeconds);
    if (shipView) {
      rig.showFreely(shipView, deltaSeconds);
      shipMode.draw(level.anchorOf(level.homeTargetId, 0));
    } else circleFocus(deltaSeconds, frameOfView);
    dissolve.followZoom(rig.distance);
    followRegion();
    sharedUniforms.time.value = (nowMs / 1e3) % 1e4;
    const currentRate = flight ? flight.timeRate : timeRate(state, level.timeline.rates);
    const playDirection = Math.sign(currentRate);
    sharedUniforms.playTime.value = (sharedUniforms.playTime.value + playDirection * deltaSeconds) % 1e4;
    sharedUniforms.org.value.copy(rig.origin);
    level.updateObjects({
      timeMs: state.timeMs,
      timeRate: currentRate,
      deltaSeconds,
      focusId: state.focusId,
      isTargetFocused: state.isTargetFocused,
      insideTargetId: state.insideTargetId,
      horizon: state.lookMode === 'horizon' ? frameOfView : null,
      probeLookFrame,
      isSkyMapShown: state.isSkyMapShown,
      isShipFlying: shipView !== null,
      backgroundView,
      markedTargetId: shipMode.markedTargetId,
      origin: rig.origin,
      camera: rig.camera,
      cameraDistance: shipView ? shipMode.gap : rig.isInside ? 0 : rig.distance,
    });
    renderer.render(level.scene, rig.camera);
    if (shipMode.instruments) shipBar.showInstruments(shipMode.instruments, rig.screenCenterY);
    labels.draw(rig.camera, {
      width,
      height,
      topInset: labelTopInset,
      focusId: shipMode.markedTargetId ?? state.focusId,
      isShipFlying: shipView !== null,
      markedId: shipMode.markedTargetId,
    });
    if (nowMs - lastCardRefreshMs > CARD_REFRESH_MS) {
      lastCardRefreshMs = nowMs;
      refreshLive();
    }
    backgroundOverlay?.refresh(state.timeMs);
    // nobody zooms a background, so the next level is not even loaded
    if (!isBackground) followLevel();
  }

  function updateLabelInset(): void {
    // 0 for those that are hidden
    const bottoms = ['#top', '#viewpoint', '#journey'].map((id) => query(id).offsetTop + query(id).offsetHeight);
    labelTopInset = Math.max(...bottoms) + LABEL_TOP_GAP;
  }

  function resize(): void {
    width = innerWidth;
    height = innerHeight;
    resizeRenderer(renderer, width, height);
    // only one of them is shown
    const barHeight = ['#dock', '#flight', '#ship'].reduce((sum, id) => sum + query(id).offsetHeight, 0);
    const isNarrow = width < NARROW_WIDTH;
    document.documentElement.style.setProperty('--dock', `${barHeight}px`);
    const dockHeight = barHeight + query('#console').offsetHeight;
    const cardHeight = isNarrow && state.card ? query('#card').offsetHeight : 0;
    const controlsInset = dockHeight + cardHeight - (isNarrow ? 110 : 50);
    rig.resize(width, height, fullPicture.isOn ? 0 : controlsInset);
    updateLabelInset();
  }

  function togglePlay(): void {
    if (flightPlayer.state) {
      flightPlayer.togglePause();
      return;
    }
    state.isPlaying = !state.isPlaying;
    refresh();
  }

  function setRate(rateIndex: number): void {
    state.rateIndex = rateIndex;
    refresh();
  }

  const showEverything = (): void => void openRegion(outermostRegionId, {});

  function closeCard(): void {
    state.card = null;
    refresh();
  }

  function goBack(): boolean {
    const dialog = document.querySelector<HTMLDialogElement>('dialog[open]:not(#welcome)');
    if (dialog) dialog.close();
    else if (welcomeDialog.isOpen) return false;
    else if (fullPicture.isOn) fullPicture.leave();
    else if (flightPlayer.state || shipMode.view) endFlight();
    else if (state.insideTargetId !== null) leaveViewpoint();
    else if (journeyPlayer.state) journeyPlayer.end();
    else if (state.card) closeCard();
    else return false;
    return true;
  }

  function showAsBackground(): void {
    document.body.classList.add('background');
    fullPicture.hideControls();
    if (backgroundView) state.rateIndex = 0;
    if (backgroundView?.target) lookStraightAt(backgroundView.target.id);
    else setDimension(2);
    const stayLively = (): void => void (quietFromMs = performance.now() + QUIET_AFTER_MS);
    stayLively();
    addEventListener('resize', stayLively);
    renderer.setAnimationLoop((nowMs) => {
      const isQuiet = backgroundView !== null && nowMs > quietFromMs;
      if (nowMs - lastFrameMs >= (isQuiet ? QUIET_FRAME_MS : BACKGROUND_FRAME_MS)) frame(nowMs);
    });
  }

  // at its true size and along the y axis of the frame it is seen in
  function lookStraightAt(targetId: string): void {
    showInstantly({ scaleMode: HORIZON_SCALE_MODE, dimension: 3 });
    rig.finishFlight();
    state.focusId = targetId;
    state.isTargetFocused = true;
    rig.polarAngle = FLAT_POLAR_ANGLE;
    rig.azimuth = 0;
  }

  function changeRate(step: number): void {
    if (flightPlayer.state) {
      changeFlight(() => flightPlayer.skip(step));
      return;
    }
    const maxIndex = level.timeline.rates.length - 1;
    setRate(Math.max(-maxIndex, Math.min(maxIndex, state.rateIndex + step)));
  }

  function jumpToToday(): void {
    state.timeMs = Date.now();
    refresh();
    showToast('Heute');
  }

  const backgroundOverlay = backgroundView && createBackgroundOverlay(backgroundView);
  const fullPicture = createFullPicture(resize);
  const topBar = createTopBar({
    toggleMusic() {
      music.toggle();
      return music.isOn;
    },
    setScaleMode,
    setDimension,
  });
  const dock = createDock({
    regionLinks,
    outermostRegionId,
    selectTarget: (id) => goTo(id, { card: true }),
    selectRegion: (id) => void openRegion(id),
    showAll: showEverything,
    togglePlay,
    jumpToNow() {
      state.timeMs = Date.now();
      state.rateIndex = 0;
      state.isPlaying = true;
      refresh();
      showToast('Jetzt, in Echtzeit');
    },
    jumpToToday,
    changeRate,
    setRate(rateIndex) {
      state.isPlaying = true;
      setRate(rateIndex);
    },
    openTimeDialog: () => timeDialog.open(state.timeMs, level.timeline.findUpcomingMoments(state.timeMs)),
  });
  const infoCard = createInfoCard({
    close: closeCard,
    followShortcut: (timeMs) => jumpTo(timeMs),
    fly: () => goTo(state.cardTargetId, { card: true }),
    lookAround: () => lookAroundFrom(state.cardTargetId),
  });
  const viewpointBar = createViewpointBar({
    toggleLookMode,
    toggleSkyMap() {
      state.isSkyMapShown = !state.isSkyMapShown;
      refresh();
    },
    choosePlace: () => placeDialog.open(state.place),
    leave: leaveViewpoint,
  });
  const placeDialog = createPlaceDialog((place) => {
    state.place = place;
    savePlace(place);
    refresh();
  });
  const creditsDialog = createCreditsDialog(credits);
  onClick('#about', () => creditsDialog.open());
  const welcomeDialog = createWelcomeDialog(() => creditsDialog.open());
  const searchDialog = createSearchDialog({
    loadEntries: loadSearchEntries,
    select: (entry) => void openLink(entry),
    showError: () => showToast('Die Suche konnte nicht geladen werden. Bitte noch einmal versuchen.'),
  });
  onClick('#search-open', () => void searchDialog.open());
  const journeyPlayer = createJourneyPlayer({
    travelTo,
    stopTravelling: () => rig.cancelFlight(focusAnchor()),
    onChange() {
      journeyBar.refresh(journeyPlayer.state);
      updateLabelInset();
    },
    onFinish: () => showToast('Ende der Reise'),
    onError(error) {
      showToast('Hier geht es gerade nicht weiter. Bitte noch einmal versuchen.');
      console.error(error);
    },
  });
  const journeyBar = createJourneyBar(journeyPlayer);
  const showJourneyError = (): void => showToast('Die Reisen konnten nicht geladen werden. Bitte noch einmal versuchen.');
  const routePlanner = createRoutePlanner({
    loadEntries: loadSearchEntries,
    start: journeyPlayer.start,
    showError: showJourneyError,
  });
  const journeyDialog = createJourneyDialog({
    loadJourneys,
    loadOwnJourney: routePlanner.loadJourney,
    start: journeyPlayer.start,
    planOwnJourney: () => void routePlanner.open(),
    showError: showJourneyError,
  });
  onClick('#journeys-open', () => void journeyDialog.open());
  const flightPlayer = createFlightPlayer(() => refreshLive());
  // the picture changes at once, so the old one fades
  const changeFlight = (change: () => void): void => {
    change();
    const flight = flightPlayer.state;
    if (flight) showFlight(flight.plan, flight.view);
  };
  const flightBar = createFlightBar({
    togglePause: flightPlayer.togglePause,
    seek: flightPlayer.seek,
    skip: (step) => changeFlight(() => flightPlayer.skip(step)),
    setView: (view) => changeFlight(() => flightPlayer.setView(view)),
    end: endFlight,
  });
  // how fast the planets, moons and satellites move while the ship flies
  const changeShipTimeRate = (step: 1 | -1): void =>
    setRate(Math.max(0, Math.min(SHIP_MAX_RATE_INDEX, state.rateIndex + step)));
  const shipMode = createShipMode({
    requestEnd: () => void goBack(),
    changeTimeRate: changeShipTimeRate,
    onChange() {
      refresh();
      // the console of the cockpit takes room
      resize();
    },
  });
  const shipBar = createShipBar({
    toggleView: shipMode.toggleView,
    toggleSound: shipMode.toggleSound,
    changeTimeRate: changeShipTimeRate,
    end: endFlight,
  });
  const flightDialog = createFlightDialog({
    loadFlights,
    start: (plan, view) => void startFlight(plan, view),
    // a touch screen alone has no controls for it yet
    canFlyShip: () => findGamepad() !== null || matchMedia('(any-pointer: fine)').matches,
    flyShip: () => void startShip(),
    showError: () => showToast('Die Flüge konnten nicht geladen werden. Bitte noch einmal versuchen.'),
  });
  onClick('#flights-open', () => void flightDialog.open());
  const timeDialog = createTimeDialog({ jumpTo, jumpToToday });

  if (!isBackground) attachKeyboard({
    isBlocked: () =>
      // the ship has its own keys
      shipMode.view !== null ||
      [welcomeDialog, timeDialog, placeDialog, creditsDialog, searchDialog, journeyDialog, routePlanner, flightDialog].some(({ isOpen }) => isOpen),
    togglePlay,
    openSearch: () => void searchDialog.open(),
    openJourneys: () => void journeyDialog.open(),
    openFlights: () => void flightDialog.open(),
    toggleFullPicture: () => (fullPicture.isOn ? fullPicture.leave() : fullPicture.enter()),
    zoom,
    showOverview() {
      if (fullPicture.isOn) fullPicture.leave();
      else if (flightPlayer.state) endFlight();
      else if (state.insideTargetId !== null) leaveViewpoint();
      else if (journeyPlayer.state) journeyPlayer.end();
      else showEverything();
    },
    changeRate,
  });
  if (!isBackground) attachPointerInput(canvas, {
    startDrag() {
      approach = null;
      if (shipMode.view) return;
      journeyPlayer.pause();
      rig.cancelFlight(focusAnchor());
    },
    rotate: (dx, dy) => (shipMode.view ? shipMode.look(dx, dy) : rig.rotateBy(dx, dy)),
    pan: (dx, dy) => (shipMode.view ? shipMode.look(dx, dy) : rig.panBy(dx, dy)),
    zoom,
    isTouchPanning: () => state.dimension === 2,
    pressTurnButton: () => setDimension(3),
    tap(x, y) {
      if (fullPicture.isOn) {
        fullPicture.leave();
        return;
      }
      tapObject(x, y);
    },
  });
  addEventListener('resize', resize);
  new ResizeObserver(resize).observe(query('#card'));

  showLevel(initialLevel);
  goTo('');
  resize();
  if (isBackground) showAsBackground();
  else {
    renderer.setAnimationLoop(frame);
    welcomeDialog.openIfUnconfirmed();
  }

  return { state, camera: rig, renderer, goTo, openRegion, lookAroundFrom, setScaleMode, setDimension, jumpTo, goBack, frame };
}
