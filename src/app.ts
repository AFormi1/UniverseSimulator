import type { WebGLRenderer } from 'three';
import { CameraRig, FLAT_POLAR_ANGLE, OVERVIEW_AZIMUTH, OVERVIEW_POLAR_ANGLE } from './engine/camera-rig';
import { advanceTime, MAX_RATE_INDEX, timeRate } from './engine/clock';
import { LabelLayer } from './engine/labels';
import type { FocusTarget, Level, Pose, Region, Transition } from './engine/level';
import { prefersReducedMotion } from './engine/motion';
import { createMusic } from './engine/music';
import { attachPointerInput } from './engine/pointer-input';
import { createRenderer, resizeRenderer } from './engine/renderer';
import { sharedUniforms } from './engine/shared-uniforms';
import { createState, type AppState } from './engine/state';
import { createDock } from './ui/dock';
import { query } from './ui/dom';
import { createInfoCard } from './ui/info-card';
import { attachKeyboard } from './ui/keyboard';
import { createTimeDialog } from './ui/time-dialog';
import { showToast } from './ui/toast';
import { createTopBar } from './ui/top-bar';

const NARROW_WIDTH = 700;
const CARD_REFRESH_MS = 120;
const DEFAULT_SCALE_MODE = 0;

export interface App {
  readonly state: AppState;
  readonly camera: CameraRig;
  readonly renderer: WebGLRenderer;
  goTo(targetId: string, options?: { card?: boolean }): void;
  showRegion(regionId: string, options?: { card?: boolean }): void;
  setScaleMode(mode: number): void;
  setDimension(dimension: AppState['dimension']): void;
  jumpTo(timeMs: number, targetId?: string): void;
  frame(nowMs: number): void;
}

function createRendererOrExplain(canvas: HTMLCanvasElement): WebGLRenderer {
  try {
    return createRenderer(canvas);
  } catch (error) {
    showToast('Dieser Browser unterstützt kein WebGL. Bitte einen aktuellen Browser verwenden.', 1e9);
    throw error;
  }
}

export function startApp(level: Level): App {
  const canvas = query<HTMLCanvasElement>('#cv');
  canvas.setAttribute('aria-label', level.viewLabel);
  const renderer = createRendererOrExplain(canvas);
  const state = createState(level.homeTargetId, level.homeRegionId);
  const rig = new CameraRig();
  const music = createMusic(level.moodOf(null, state.regionId));
  const labels = new LabelLayer(query('#labels'), level.labels);
  let width = 1;
  let height = 1;
  let lastFrameMs = performance.now();
  let lastCardRefreshMs = 0;

  const regionsBySize = [...level.regions].sort((a, b) => a.radius - b.radius);

  const findRegion = (id: string): Region => {
    const region = level.regions.find((candidate) => candidate.id === id);
    if (!region) throw new Error(`Unknown region: ${id}`);
    return region;
  };

  const overviewDistance = (region: Region): number =>
    rig.overviewDistance(region.radius, width < NARROW_WIDTH ? 290 : 150);

  // the regions change halfway between their overviews
  function regionIdAt(distance: number): string {
    if (state.scaleMode !== DEFAULT_SCALE_MODE) return level.homeRegionId;
    const index = regionsBySize.findIndex((region, i) => {
      const next = regionsBySize[i + 1];
      return !next || distance < Math.sqrt(overviewDistance(region) * overviewDistance(next));
    });
    return regionsBySize[index].id;
  }

  const hasTarget = (id: string): boolean => level.targets.some((target) => target.id === id);

  const targetPose = (id: string) =>
    level.closeUpPose(id, { azimuth: rig.azimuth, isNarrow: width < NARROW_WIDTH });

  function refreshLive(): void {
    dock.showTime(state.timeMs);
    if (state.card === 'target') {
      infoCard.showFacts(
        level.factsOf(state.focusId, state.timeMs),
        level.shortcutOf(state.focusId, state.timeMs),
      );
    } else if (state.card === 'region') {
      infoCard.showFacts(findRegion(state.regionId).facts, null);
    }
  }

  function cardSubject(): FocusTarget | Region | null {
    if (state.card === 'region') return findRegion(state.regionId);
    if (state.card === 'target') return level.targets.find((target) => target.id === state.focusId)!;
    return null;
  }

  function refresh(): void {
    topBar.refresh(state);
    dock.refresh(state);
    infoCard.show(cardSubject());
    music.setMood(level.moodOf(state.card === 'target' ? state.focusId : null, state.regionId));
    refreshLive();
  }

  function flyTo(pose: Pose): void {
    rig.flyTo(state.dimension === 2 ? { distance: pose.distance, polarAngle: FLAT_POLAR_ANGLE, azimuth: 0 } : pose);
  }

  function flyToRegion(regionId: string): void {
    rig.finishTransition();
    state.focusId = level.homeTargetId;
    state.regionId = regionId;
    state.card = null;
    flyTo({
      distance: overviewDistance(findRegion(regionId)),
      polarAngle: OVERVIEW_POLAR_ANGLE,
      azimuth: OVERVIEW_AZIMUTH,
    });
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

  // zooming in or out leads from one region to the next
  function followRegion(): void {
    if (rig.isFlying) return;
    const regionId = regionIdAt(rig.distance);
    if (regionId === state.regionId) return;
    state.regionId = regionId;
    if (state.card) {
      const isBackAtTarget = regionId === level.homeRegionId && state.focusId !== level.homeTargetId;
      state.card = isBackAtTarget ? 'target' : 'region';
    }
    refresh();
  }

  // an unknown id or the home target without a card shows the overview
  function goTo(targetId: string, options: { card?: boolean } = {}): void {
    if (!hasTarget(targetId) || (targetId === level.homeTargetId && !options.card)) {
      flyToRegion(level.homeRegionId);
      return;
    }
    rig.finishTransition();
    state.focusId = targetId;
    state.regionId = level.homeRegionId;
    state.card = 'target';
    level.updatePositions(state.timeMs);
    flyTo(targetPose(targetId));
    refresh();
  }

  // completes a running transition and flight at once
  function land(): void {
    rig.finishTransition();
    level.updatePositions(state.timeMs);
    rig.finishFlight();
  }

  function setScaleMode(mode: number): void {
    if (state.regionId !== level.homeRegionId) {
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
      if (focusId !== level.homeTargetId || state.card === 'target') rig.distance *= newRadius / radius;
      radius = newRadius;
    });
    refresh();
  }

  function setDimension(dimension: AppState['dimension']): void {
    if (dimension === state.dimension) return;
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
    else if (state.card === 'target') {
      const pose = targetPose(state.focusId);
      turn = rig.createTurn(pose.polarAngle, pose.azimuth);
    } else turn = rig.createTurn(OVERVIEW_POLAR_ANGLE, OVERVIEW_AZIMUTH);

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
    state.timeMs = Math.min(level.timeRange.maxMs, Math.max(level.timeRange.minMs, timeMs));
    state.isPlaying = false;
    timeDialog.close();
    if (targetId !== undefined) goTo(targetId, { card: true });
    refresh();
  }

  function frame(nowMs: number): void {
    const deltaSeconds = Math.min(0.1, (nowMs - lastFrameMs) / 1e3);
    lastFrameMs = nowMs;
    if (advanceTime(state, deltaSeconds, level.timeRange)) {
      refresh();
      showToast('Ende des berechenbaren Zeitraums');
    }
    rig.advanceTransition(nowMs);
    level.updatePositions(state.timeMs);
    rig.follow(level.positionOf(state.focusId), deltaSeconds);
    const minDistance = rig.isFlying ? 1e-9 : level.radiusOf(state.focusId) * 1.5;
    rig.update(deltaSeconds, minDistance, level.maxDistance);
    followRegion();
    sharedUniforms.time.value = (nowMs / 1e3) % 1e4;
    sharedUniforms.org.value.copy(rig.origin);
    level.updateObjects({
      timeMs: state.timeMs,
      timeRate: timeRate(state),
      deltaSeconds,
      focusId: state.focusId,
      isTargetFocused: state.card === 'target',
      origin: rig.origin,
      camera: rig.camera,
      cameraDistance: rig.distance,
    });
    renderer.render(level.scene, rig.camera);
    labels.draw(rig.camera, width, height, state.focusId);
    if (nowMs - lastCardRefreshMs > CARD_REFRESH_MS) {
      lastCardRefreshMs = nowMs;
      refreshLive();
    }
  }

  function resize(): void {
    width = innerWidth;
    height = innerHeight;
    resizeRenderer(renderer, width, height);
    const dockHeight = query('#dock').offsetHeight;
    const isNarrow = width < NARROW_WIDTH;
    document.documentElement.style.setProperty('--dock', `${dockHeight}px`);
    const cardHeight = isNarrow && state.card ? query('#card').offsetHeight : 0;
    rig.resize(width, height, dockHeight + cardHeight - (isNarrow ? 110 : 50));
  }

  function togglePlay(): void {
    state.isPlaying = !state.isPlaying;
    refresh();
  }

  function setRate(rateIndex: number): void {
    state.rateIndex = rateIndex;
    refresh();
  }

  const showHomeRegion = (): void => showRegion(level.homeRegionId);

  function closeCard(): void {
    if (state.card === 'target') goTo('');
    else {
      state.card = null;
      refresh();
    }
  }

  const topBar = createTopBar({
    regions: level.regions,
    scaleModes: level.scaleModes,
    toggleMusic() {
      music.toggle();
      return music.isOn;
    },
    setScaleMode,
    setDimension,
  });
  const dock = createDock({
    targets: level.targets,
    regions: level.regions,
    homeRegionId: level.homeRegionId,
    selectTarget: (id) => goTo(id, { card: true }),
    selectRegion: (id) => showRegion(id, { card: true }),
    showAll: showHomeRegion,
    togglePlay,
    jumpToNow() {
      state.timeMs = Date.now();
      state.rateIndex = 0;
      state.isPlaying = true;
      refresh();
      showToast('Jetzt, in Echtzeit');
    },
    setRate(rateIndex) {
      state.isPlaying = true;
      setRate(rateIndex);
    },
    openTimeDialog: () => timeDialog.open(state.timeMs, level.findUpcomingMoments(state.timeMs)),
  });
  const infoCard = createInfoCard({ close: closeCard, followShortcut: (timeMs) => jumpTo(timeMs) });
  const timeDialog = createTimeDialog({
    timeRange: level.timeRange,
    moments: level.moments,
    note: level.timeNote,
    jumpTo,
  });

  attachKeyboard({
    isBlocked: () => timeDialog.isOpen,
    togglePlay,
    zoom: (factor) => rig.zoom(factor),
    showOverview: showHomeRegion,
    changeRate: (step) => setRate(Math.max(-MAX_RATE_INDEX, Math.min(MAX_RATE_INDEX, state.rateIndex + step))),
  });
  attachPointerInput(canvas, {
    startDrag: () => rig.cancelFlight(level.positionOf(state.focusId)),
    rotate: (dx, dy) => rig.rotateBy(dx, dy),
    pan: (dx, dy) => rig.panBy(dx, dy),
    zoom: (factor) => rig.zoom(factor),
    isDragPanning: () => state.dimension === 2,
    pressMiddleButton: () => setDimension(3),
    tap(x, y) {
      const targetId = labels.pick(x, y);
      if (targetId !== null) goTo(targetId, { card: true });
    },
  });
  addEventListener('resize', resize);
  new ResizeObserver(resize).observe(query('#card'));
  resize();

  // start further out than the overview and fly in
  rig.distance = overviewDistance(findRegion(level.homeRegionId)) * (prefersReducedMotion ? 1 : 1.9);
  level.updatePositions(state.timeMs);
  rig.centerOn(level.positionOf(state.focusId));
  goTo('');
  resize();
  renderer.setAnimationLoop(frame);

  return { state, camera: rig, renderer, goTo, showRegion, setScaleMode, setDimension, jumpTo, frame };
}
