import { MathUtils, Matrix4, Quaternion, Vector3 } from 'three';

// seconds before a stop at which skipping to it begins
const APPROACH_SECONDS = 6;
// how long the text of a stop stays afterwards
const TEXT_SECONDS = 11;
// share of the way to the next stop at which the view turns there
const TURN_START = 0.35;
const TURN_END = 0.6;

const UP = new Vector3(0, 1, 0);

export type FlightView = 'outside' | 'onboard';

export interface FlightStop {
  readonly name: string;
  readonly description: string;
  readonly timeMs: number;
  // where someone on board looks
  readonly lookAtId: string;
  // simulated seconds per real second at the stop, further away the time runs faster and faster
  readonly secondsPerSecond: number;
  // real seconds to the next stop
  readonly travelSeconds: number;
}

// the way of a space probe, watched in time lapse
export interface FlightPlan {
  readonly levelId: string;
  readonly targetId: string;
  readonly name: string;
  readonly description: string;
  readonly stops: readonly FlightStop[];
}

export interface FlightState {
  readonly plan: FlightPlan;
  readonly view: FlightView;
  readonly isPaused: boolean;
  // real seconds since the start
  readonly seconds: number;
  readonly totalSeconds: number;
  readonly timeMs: number;
  // simulated seconds per real second, 0 while paused
  readonly timeRate: number;
  // null on the way between two stops
  readonly stop: FlightStop | null;
  readonly nextStop: FlightStop;
}

export interface FlightPlayer {
  // null when there is no flight
  readonly state: FlightState | null;
  start(plan: FlightPlan, view: FlightView): void;
  setView(view: FlightView): void;
  advance(deltaSeconds: number): void;
  togglePause(): void;
  seek(seconds: number): void;
  // to a stop before or after the current one
  skip(step: number): void;
  end(): void;
  // Turns "ahead" (-z) to what is interesting right now, seen from the probe.
  lookFrame(anchorOf: (targetId: string) => Vector3): Quaternion;
}

interface Pace {
  timeAt(seconds: number): number;
  rateAt(seconds: number): number;
}

// Time that starts at the given rate and covers the span in the given real seconds, growing like a sinh curve.
function createPace(spanSeconds: number, realSeconds: number, startRate: number): Pace {
  const growth = spanSeconds / (startRate * realSeconds);
  let low = 0;
  let high = 50;
  // solves sinh(x) / x = growth
  for (let i = 0; i < 60; i++) {
    const middle = (low + high) / 2;
    if (Math.sinh(middle) / middle < growth) low = middle;
    else high = middle;
  }
  const stretch = high;
  return {
    timeAt: (seconds) => ((startRate * realSeconds) / stretch) * Math.sinh((seconds / realSeconds) * stretch),
    rateAt: (seconds) => startRate * Math.cosh((seconds / realSeconds) * stretch),
  };
}

// slow at both stops and fast in between
function createLeg(from: FlightStop, to: FlightStop): Pace {
  const halfSeconds = from.travelSeconds / 2;
  const halfSpan = (to.timeMs - from.timeMs) / 2e3;
  const start = createPace(halfSpan, halfSeconds, from.secondsPerSecond);
  const end = createPace(halfSpan, halfSeconds, to.secondsPerSecond);
  const isInStart = (seconds: number): boolean => seconds < halfSeconds;
  const untilEnd = (seconds: number): number => from.travelSeconds - seconds;
  return {
    timeAt: (seconds) =>
      isInStart(seconds)
        ? from.timeMs + start.timeAt(seconds) * 1e3
        : to.timeMs - end.timeAt(untilEnd(seconds)) * 1e3,
    rateAt: (seconds) => (isInStart(seconds) ? start.rateAt(seconds) : end.rateAt(untilEnd(seconds))),
  };
}

const frameToward = (direction: Vector3): Quaternion =>
  new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(new Vector3(), direction, UP));

export function createFlightPlayer(onChange: () => void): FlightPlayer {
  let plan: FlightPlan | null = null;
  let legs: Pace[] = [];
  // real seconds from the start to each stop
  let stopSeconds: number[] = [];
  let view: FlightView = 'outside';
  let seconds = 0;
  let isPaused = false;

  const totalSeconds = (): number => stopSeconds[stopSeconds.length - 1];

  const legIndex = (): number => {
    const next = stopSeconds.findIndex((start) => start > seconds);
    return (next < 0 ? stopSeconds.length : next) - 1;
  };

  // the last stop belongs to the leg that leads there
  const currentLeg = () => {
    const index = Math.min(legIndex(), legs.length - 1);
    return { index, pace: legs[index], elapsed: seconds - stopSeconds[index] };
  };

  function seek(newSeconds: number): void {
    seconds = Math.min(totalSeconds(), Math.max(0, newSeconds));
  }

  return {
    get state() {
      if (!plan) return null;
      const { index, pace, elapsed } = currentLeg();
      const shownStop = plan.stops.find(
        (_, i) => seconds >= stopSeconds[i] - APPROACH_SECONDS && seconds < stopSeconds[i] + TEXT_SECONDS,
      );
      return {
        plan,
        view,
        isPaused,
        seconds,
        totalSeconds: totalSeconds(),
        timeMs: pace.timeAt(elapsed),
        timeRate: isPaused ? 0 : pace.rateAt(elapsed),
        stop: shownStop ?? null,
        nextStop: plan.stops[index + 1],
      };
    },
    start(newPlan, newView) {
      plan = newPlan;
      view = newView;
      const { stops } = plan;
      legs = stops.slice(1).map((stop, index) => createLeg(stops[index], stop));
      stopSeconds = [0];
      for (const { travelSeconds } of stops.slice(0, -1)) {
        stopSeconds.push(stopSeconds[stopSeconds.length - 1] + travelSeconds);
      }
      seconds = 0;
      isPaused = false;
      onChange();
    },
    setView(newView) {
      view = newView;
      onChange();
    },
    advance(deltaSeconds) {
      if (!plan || isPaused) return;
      seek(seconds + deltaSeconds);
      if (seconds < totalSeconds()) return;
      isPaused = true;
      onChange();
    },
    togglePause() {
      // starts over at the end
      if (isPaused && seconds === totalSeconds()) seconds = 0;
      isPaused = !isPaused;
      onChange();
    },
    seek(newSeconds) {
      seek(newSeconds);
      onChange();
    },
    skip(step) {
      // right before a stop counts as being there
      const starts = stopSeconds.map((start) => Math.max(0, start - APPROACH_SECONDS));
      const current = starts.filter((start) => start <= seconds + 0.01).length - 1;
      const index = Math.min(starts.length - 1, Math.max(0, current + step));
      seek(index === current && step > 0 ? totalSeconds() : starts[index]);
      onChange();
    },
    end() {
      if (!plan) return;
      plan = null;
      onChange();
    },
    lookFrame(anchorOf) {
      if (!plan) throw new Error('No flight to look around from');
      const { index, elapsed } = currentLeg();
      const probe = anchorOf(plan.targetId).clone();
      const [from, to] = [plan.stops[index], plan.stops[index + 1]].map(({ lookAtId }) =>
        frameToward(anchorOf(lookAtId).clone().sub(probe)),
      );
      return from.slerp(to, MathUtils.smoothstep(elapsed / plan.stops[index].travelSeconds, TURN_START, TURN_END));
    },
  };
}
