import { Euler, MathUtils, Quaternion, Vector3, type Scene } from 'three';
import type { FreeView } from './camera-rig';
import { createEngineSound } from './engine-sound';
import { mix } from './math';
import { prefersReducedMotion } from './motion';
import { createShip, type FlightSpace, type Ship } from './ship';
import { attachShipInput, type ShipInput } from './ship-input';
import { createShipModel, type ShipModel } from './ship-model';

export type ShipView = 'behind' | 'cockpit';

// from the ship to the camera behind it, the ship has its real size next to everything
const CAMERA_DISTANCE_KM = 0.03;
// in camera distances
const BEHIND_OFFSET = new Vector3(0, 0.16, 1);
const BEHIND_FIELD_OF_VIEW = 45;
const COCKPIT_FIELD_OF_VIEW = 60;
// the distance of the near plane, as a share of the one to the nearest surface
const NEAR_SHARE = 0.3;
// in camera distances, closer than this the depths of far away things could no longer be told apart
const MIN_NEAR = 0.1;
// how much of the way into the cockpit the ship can still be seen
const SHIP_HIDDEN_SHARE = 0.4;
// per second
const VIEW_CHANGE_RATE = 6;
const CAMERA_FOLLOW_RATE = 6;
const LOOK_RETURN_RATE = 3;
// seconds after the last movement of the mouse
const LOOK_HOLD_SECONDS = 0.8;
const MAX_LOOK_TURN = 2.6;
const MAX_LOOK_PITCH = 1.2;
const LOOK_RADIANS_PER_PIXEL = 0.005;
// how far the ship leans into a turn of the rudder
const MAX_BANK = 0.35;
const KM_PER_METRE = 1e-3;
const SECONDS_PER_HOUR = 3600;

export interface ShipStart {
  readonly scene: Scene;
  readonly space: FlightSpace;
  readonly position: Vector3;
  readonly direction: Vector3;
}

// something the scanner shows, the direction is that seen from the seat
export interface ScannerContact {
  readonly name: string;
  readonly color: string;
  readonly direction: Vector3;
}

export interface ShipInstruments {
  readonly speedKmh: number;
  // the marked target, else what the cross-hairs are on or what is nearest, with the distance to its surface
  readonly placeName: string;
  readonly placeDistanceKm: number;
  readonly isPlaceMarked: boolean;
  readonly isAimed: boolean;
  readonly thrust: number;
  readonly boost: number;
  // "up" of the scene, seen from the seat
  readonly up: Vector3;
  readonly contacts: readonly ScannerContact[];
  // the nose is where the camera looks
  readonly isLookingAhead: boolean;
}

export interface ShipMode {
  // null while there is no flight
  readonly view: ShipView | null;
  // from the ship to the nearest surface, in scene units
  readonly gap: number;
  readonly markedTargetId: string | null;
  readonly instruments: ShipInstruments | null;
  readonly isSoundOn: boolean;
  toggleSound(): void;
  start(start: ShipStart): void;
  end(): void;
  toggleView(): void;
  // turns the head, in pixels of the pointer
  look(dx: number, dy: number): void;
  // null when the controls have ended the flight
  advance(deltaSeconds: number): FreeView | null;
  // the light comes from this place in the scene
  draw(lightPosition: Vector3): void;
}

interface Flight {
  readonly space: FlightSpace;
  readonly ship: Ship;
  readonly input: ShipInput;
  readonly model: ShipModel;
  // follows the ship with a little delay
  readonly cameraOrientation: Quaternion;
  // from 0 behind the ship to 1 in the cockpit
  cockpitShare: number;
  // of the head, turned with the pointer
  lookTurn: number;
  lookPitch: number;
  secondsSincePointer: number;
}

// a ship that is flown freely, with the camera behind it or in its cockpit
export function createShipMode(actions: {
  requestEnd(): void;
  changeTimeRate(step: 1 | -1): void;
  onChange(): void;
}): ShipMode {
  const sound = createEngineSound();
  let flight: Flight | null = null;
  // kept for the next flight
  let view: ShipView = 'behind';

  function toggleView(): void {
    view = view === 'behind' ? 'cockpit' : 'behind';
    actions.onChange();
  }

  function advanceLook(current: Flight, deltaSeconds: number): void {
    current.secondsSincePointer += deltaSeconds;
    if (current.secondsSincePointer < LOOK_HOLD_SECONDS) return;
    current.lookTurn = MathUtils.damp(current.lookTurn, 0, LOOK_RETURN_RATE, deltaSeconds);
    current.lookPitch = MathUtils.damp(current.lookPitch, 0, LOOK_RETURN_RATE, deltaSeconds);
  }

  const cameraDistance = ({ space }: Flight): number => CAMERA_DISTANCE_KM / space.kmPerUnit;

  function readInstruments({ ship, space, lookTurn, lookPitch }: Flight): ShipInstruments {
    const place = ship.marked ?? ship.aimedAt ?? ship.nearest;
    const toSeat = ship.orientation.clone().invert();
    return {
      speedKmh: ship.speed * space.kmPerUnit * SECONDS_PER_HOUR,
      placeName: place.name,
      placeDistanceKm: (ship.position.distanceTo(place.position) - place.radius) * space.kmPerUnit,
      isPlaceMarked: ship.marked !== null,
      isAimed: ship.aimedAt !== null,
      thrust: ship.thrust,
      boost: ship.boost,
      up: new Vector3(0, 1, 0).applyQuaternion(toSeat),
      contacts: space.findObstacles().map(({ name, color, position }) => ({
        name,
        color,
        direction: position.clone().sub(ship.position).applyQuaternion(toSeat).normalize(),
      })),
      isLookingAhead: Math.abs(lookTurn) + Math.abs(lookPitch) < 0.02,
    };
  }
  return {
    get view() {
      return flight && view;
    },
    get gap() {
      return flight?.ship.gap ?? 0;
    },
    get markedTargetId() {
      return flight?.ship.marked?.id ?? null;
    },
    get instruments() {
      return flight && readInstruments(flight);
    },
    get isSoundOn() {
      return sound.isOn;
    },
    toggleSound() {
      sound.toggle();
      actions.onChange();
    },
    start({ scene, space, position, direction }) {
      const ship = createShip(space, { position, direction });
      flight = {
        space,
        ship,
        input: attachShipInput({
          toggleMark: ship.toggleMark,
          toggleView,
          changeTimeRate: actions.changeTimeRate,
          end: actions.requestEnd,
        }),
        model: createShipModel(scene),
        cameraOrientation: ship.orientation.clone(),
        cockpitShare: Number(view === 'cockpit'),
        lookTurn: 0,
        lookPitch: 0,
        secondsSincePointer: Infinity,
      };
    },
    end() {
      flight?.input.detach();
      flight?.model.remove();
      sound.stop();
      flight = null;
    },
    toggleView,
    look(dx, dy) {
      if (!flight) return;
      const { clamp } = MathUtils;
      flight.lookTurn = clamp(flight.lookTurn + dx * LOOK_RADIANS_PER_PIXEL, -MAX_LOOK_TURN, MAX_LOOK_TURN);
      flight.lookPitch = clamp(flight.lookPitch + dy * LOOK_RADIANS_PER_PIXEL, -MAX_LOOK_PITCH, MAX_LOOK_PITCH);
      flight.secondsSincePointer = 0;
    },
    advance(deltaSeconds) {
      const current = flight;
      if (!current) return null;
      const controls = current.input.read();
      // one of the buttons may have ended it
      if (flight !== current) return null;
      const { ship, cameraOrientation } = current;
      ship.advance(deltaSeconds, controls);
      advanceLook(current, deltaSeconds);
      const isInCockpit = view === 'cockpit';
      current.cockpitShare = prefersReducedMotion
        ? Number(isInCockpit)
        : MathUtils.damp(current.cockpitShare, Number(isInCockpit), VIEW_CHANGE_RATE, deltaSeconds);
      sound.update({ thrust: Math.abs(ship.thrust), boost: ship.boost, isInCockpit });
      // from the cockpit a delay would feel like swimming
      const following = 1 - Math.exp(-CAMERA_FOLLOW_RATE * deltaSeconds);
      cameraOrientation.slerp(ship.orientation, prefersReducedMotion ? 1 : mix(following, 1, current.cockpitShare));
      const look = new Quaternion().setFromEuler(new Euler(current.lookPitch, current.lookTurn, 0, 'YXZ'));
      const orientation = cameraOrientation.clone().multiply(look);
      const distance = cameraDistance(current) * (1 - current.cockpitShare);
      return {
        position: ship.position,
        offset: BEHIND_OFFSET.clone().multiplyScalar(distance).applyQuaternion(orientation),
        orientation,
        fieldOfView: mix(BEHIND_FIELD_OF_VIEW, COCKPIT_FIELD_OF_VIEW, current.cockpitShare),
        near: Math.max(ship.gap * NEAR_SHARE, cameraDistance(current) * MIN_NEAR),
      };
    },
    draw(lightPosition) {
      if (!flight) return;
      const { ship, model, cockpitShare } = flight;
      if (cockpitShare > SHIP_HIDDEN_SHARE) {
        model.update(null);
        return;
      }
      const distance = cameraDistance(flight);
      const bank = new Quaternion().setFromEuler(new Euler(0, 0, -ship.yaw * MAX_BANK));
      model.update({
        orientation: ship.orientation.clone().multiply(bank),
        unitsPerMetre: KM_PER_METRE / flight.space.kmPerUnit,
        cameraDistance: distance,
        sunDirection: lightPosition.clone().sub(ship.position).normalize(),
        power: Math.max(0, ship.thrust),
        boost: ship.boost,
      });
    },
  };
}
