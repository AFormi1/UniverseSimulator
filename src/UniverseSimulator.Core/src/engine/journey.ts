import type { SearchEntry } from './level';

// the camera goes on slowly in the meantime
const STOP_SECONDS = 6;

export interface Journey {
  readonly name: string;
  readonly description: string;
  readonly stops: readonly SearchEntry[];
}

export interface JourneyState {
  readonly stop: SearchEntry;
  readonly stopIndex: number;
  readonly stopCount: number;
  readonly isPaused: boolean;
}

interface JourneyPlayerOptions {
  // resolves on arrival, which never happens when the flight is interrupted
  travelTo(stop: SearchEntry, isCurrent: () => boolean): Promise<void>;
  // not called when the next trip follows at once
  stopTravelling(): void;
  onChange(): void;
  // after the last stop
  onFinish(): void;
  onError(error: unknown): void;
}

export interface JourneyPlayer {
  // null when there is no journey
  readonly state: JourneyState | null;
  readonly isRunning: boolean;
  start(journey: Journey): void;
  pause(): void;
  togglePause(): void;
  skipStop(): void;
  end(): void;
}

// names a stop across all levels
export const stopKeyOf = ({ levelId, targetId, id }: SearchEntry): string => `${levelId}/${targetId ?? id}`;

// goes from stop to stop, with a break at each of them
export function createJourneyPlayer(options: JourneyPlayerOptions): JourneyPlayer {
  let journey: Journey | null = null;
  let stopIndex = 0;
  let isPaused = false;
  // a break that was interrupted goes on with the next stop
  let hasArrived = false;
  let breakTimer: number | undefined;
  // tells an interrupted trip from the current one
  let tripId = 0;

  function interrupt(): void {
    tripId++;
    clearTimeout(breakTimer);
  }

  function end(): void {
    if (!journey) return;
    interrupt();
    options.stopTravelling();
    journey = null;
    options.onChange();
  }

  function pause(): void {
    if (!journey || isPaused) return;
    interrupt();
    options.stopTravelling();
    isPaused = true;
    options.onChange();
  }

  function goOn(): void {
    if (!journey) return;
    if (stopIndex + 1 < journey.stops.length) travelToStop(journey, stopIndex + 1);
    else {
      end();
      options.onFinish();
    }
  }

  function travelToStop({ stops }: Journey, index: number): void {
    interrupt();
    stopIndex = index;
    isPaused = false;
    hasArrived = false;
    const ownTripId = tripId;
    const isCurrent = (): boolean => ownTripId === tripId;
    options.onChange();
    options.travelTo(stops[index], isCurrent).then(
      () => {
        if (!isCurrent()) return;
        hasArrived = true;
        breakTimer = window.setTimeout(goOn, STOP_SECONDS * 1e3);
      },
      (error: unknown) => {
        if (!isCurrent()) return;
        pause();
        options.onError(error);
      },
    );
  }

  return {
    get state() {
      return journey && { stop: journey.stops[stopIndex], stopIndex, stopCount: journey.stops.length, isPaused };
    },
    get isRunning() {
      return journey !== null && !isPaused;
    },
    start(newJourney) {
      if (!newJourney.stops.length) return;
      journey = newJourney;
      travelToStop(journey, 0);
    },
    pause,
    togglePause() {
      if (!journey) return;
      if (!isPaused) pause();
      else if (hasArrived) goOn();
      else travelToStop(journey, stopIndex);
    },
    skipStop: goOn,
    end,
  };
}
