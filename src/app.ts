import type { WebGLRenderer } from 'three';
import { CameraRig, FLAT_POLAR_ANGLE, OVERVIEW_AZIMUTH, OVERVIEW_POLAR_ANGLE } from './engine/camera-rig';
import { Clock, MAX_RATE_INDEX } from './engine/clock';
import { LabelLayer } from './engine/labels';
import type { Level, Pose } from './engine/level';
import { prefersReducedMotion } from './engine/motion';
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

export interface App {
  readonly state: AppState;
  readonly camera: CameraRig;
  readonly renderer: WebGLRenderer;
  goTo(targetId: string, options?: { card?: boolean }): void;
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

export function startApp(level: Level, title: string): App {
  const canvas = query<HTMLCanvasElement>('#cv');
  canvas.setAttribute('aria-label', level.viewLabel);
  const renderer = createRendererOrExplain(canvas);
  const state = createState(level.homeTargetId);
  const clock = new Clock(state.timeMs);
  const rig = new CameraRig();
  const labels = new LabelLayer(query('#labels'), level.labels);
  let width = 1;
  let height = 1;
  let lastFrameMs = performance.now();
  let lastCardRefreshMs = 0;

  const overviewDistance = (): number =>
    rig.overviewDistance(level.overviewRadius, width < NARROW_WIDTH ? 290 : 150);

  const hasTarget = (id: string): boolean => level.targets.some((target) => target.id === id);

  function refreshLive(): void {
    dock.showTime(state.timeMs);
    if (!state.isCardOpen) return;
    infoCard.showFacts(
      level.factsOf(state.focusId, state.timeMs),
      level.shortcutOf(state.focusId, state.timeMs),
    );
  }

  function refresh(): void {
    topBar.refresh(state);
    dock.refresh(state);
    infoCard.show(state.isCardOpen ? level.targets.find((target) => target.id === state.focusId)! : null);
    refreshLive();
  }

  // an unknown id or the home target without a card shows the overview
  function goTo(targetId: string, options: { card?: boolean } = {}): void {
    rig.finishTransition();
    const isKnown = hasTarget(targetId);
    const isOverview = !isKnown || (targetId === level.homeTargetId && !options.card);
    state.focusId = isKnown ? targetId : level.homeTargetId;
    state.isCardOpen = !isOverview;
    level.updatePositions(state.timeMs);
    const pose: Pose = isOverview
      ? { distance: overviewDistance(), polarAngle: OVERVIEW_POLAR_ANGLE, azimuth: OVERVIEW_AZIMUTH }
      : level.closeUpPose(state.focusId, { azimuth: rig.azimuth, isNarrow: width < NARROW_WIDTH });
    rig.flyTo(state.dimension === 2 ? { distance: pose.distance, polarAngle: FLAT_POLAR_ANGLE, azimuth: 0 } : pose);
    refresh();
  }

  // completes a running transition and flight at once
  function land(): void {
    rig.finishTransition();
    level.updatePositions(state.timeMs);
    rig.finishFlight();
  }

  function setScaleMode(mode: number): void {
    land();
    state.scaleMode = mode;
    const focusId = state.focusId;
    const rescale = level.createScaleTransition(mode);
    let radius = level.radiusOf(focusId);
    rig.startTransition((progress) => {
      rescale(progress);
      // a focused object keeps its size on screen
      const newRadius = level.radiusOf(focusId);
      if (focusId !== level.homeTargetId || state.isCardOpen) rig.distance *= newRadius / radius;
      radius = newRadius;
    });
    refresh();
  }

  function setDimension(dimension: AppState['dimension']): void {
    state.dimension = dimension;
    const isFlat = dimension === 2;
    // starts from the value before a running transition gets completed
    const flatten = level.createFlattenTransition(isFlat);
    land();
    const { polarAngle, azimuth } = rig;
    rig.startTransition((progress) => {
      flatten(progress);
      rig.polarAngle = polarAngle + ((isFlat ? FLAT_POLAR_ANGLE : OVERVIEW_POLAR_ANGLE) - polarAngle) * progress;
      rig.azimuth = azimuth + ((isFlat ? 0 : OVERVIEW_AZIMUTH) - azimuth) * progress;
    });
    rig.pan.set(0, 0, 0);
    refresh();
  }

  function jumpTo(timeMs: number, targetId?: string): void {
    state.timeMs = Math.min(level.timeRange.maxMs, Math.max(level.timeRange.minMs, timeMs));
    state.isPlaying = false;
    level.handleTimeJump();
    timeDialog.close();
    if (targetId !== undefined) goTo(targetId, { card: true });
    refresh();
  }

  function frame(nowMs: number): void {
    const deltaSeconds = Math.min(0.1, (nowMs - lastFrameMs) / 1e3);
    lastFrameMs = nowMs;
    if (clock.advance(state, deltaSeconds, level.timeRange)) {
      refresh();
      showToast('Ende des berechenbaren Zeitraums');
    }
    rig.advanceTransition(nowMs);
    level.updatePositions(state.timeMs);
    rig.follow(level.positionOf(state.focusId), deltaSeconds);
    const minDistance = rig.isFlying ? 1e-9 : level.radiusOf(state.focusId) * 1.5;
    rig.update(deltaSeconds, minDistance, level.maxDistance);
    sharedUniforms.time.value = (nowMs / 1e3) % 1e4;
    sharedUniforms.org.value.copy(rig.origin);
    level.updateObjects({
      timeMs: state.timeMs,
      spinTimeMs: clock.spinTimeMs,
      deltaSeconds,
      focusId: state.focusId,
      isCardOpen: state.isCardOpen,
      origin: rig.origin,
      camera: rig.camera,
      cameraDistance: rig.distance,
      notify: showToast,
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
    const cardHeight = isNarrow && state.isCardOpen ? query('#card').offsetHeight : 0;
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

  const showOverview = (): void => goTo('');

  const topBar = createTopBar({
    title,
    scaleModes: level.scaleModes,
    action: level.action,
    runAction() {
      level.action.start(state.timeMs);
      state.rateIndex = level.action.rateIndex;
      state.isPlaying = true;
      showOverview();
      showToast(level.action.message);
    },
    setScaleMode,
    setDimension,
  });
  const dock = createDock({
    targets: level.targets,
    selectTarget: (id) => goTo(id, { card: true }),
    togglePlay,
    jumpToNow() {
      state.timeMs = Date.now();
      state.rateIndex = 0;
      state.isPlaying = true;
      level.handleTimeJump();
      refresh();
      showToast('Jetzt, in Echtzeit');
    },
    setRate(rateIndex) {
      state.isPlaying = true;
      setRate(rateIndex);
    },
    openTimeDialog: () => timeDialog.open(state.timeMs, level.findUpcomingMoments(state.timeMs)),
  });
  const infoCard = createInfoCard({ close: showOverview, followShortcut: (timeMs) => jumpTo(timeMs) });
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
    showOverview,
    changeRate: (step) => setRate(Math.max(-MAX_RATE_INDEX, Math.min(MAX_RATE_INDEX, state.rateIndex + step))),
  });
  attachPointerInput(canvas, {
    startDrag: () => rig.cancelFlight(level.positionOf(state.focusId)),
    rotate: (dx, dy) => rig.rotateBy(dx, dy),
    pan: (dx, dy) => rig.panBy(dx, dy),
    zoom: (factor) => rig.zoom(factor),
    isDragPanning: () => state.dimension === 2,
    tap(x, y) {
      const targetId = labels.pick(x, y);
      if (targetId !== null) goTo(targetId, { card: true });
    },
  });
  addEventListener('resize', resize);
  new ResizeObserver(resize).observe(query('#card'));
  resize();

  // start further out than the overview and fly in
  rig.distance = overviewDistance() * (prefersReducedMotion ? 1 : 1.9);
  level.updatePositions(state.timeMs);
  rig.centerOn(level.positionOf(state.focusId));
  goTo('');
  resize();
  renderer.setAnimationLoop(frame);

  return { state, camera: rig, renderer, goTo, setScaleMode, setDimension, jumpTo, frame };
}
