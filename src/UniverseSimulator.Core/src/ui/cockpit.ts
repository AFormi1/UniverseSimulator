import type { ScannerContact, ShipInstruments } from '../engine/ship-mode';
import { query } from './dom';
import { formatDistance, formatLightSpeed, formatPlace, formatSpeed } from './ship-format';

const DIM = 'rgba(140,190,215,.35)';
const BRIGHT = '#9fe3ff';
const FONT = '11px "Saira Semi Condensed",sans-serif';
const NAME_HEIGHT = 11;
// the ring around everything that is in front of the window
const WINDOW_ANGLE = Math.PI / 6;
const LAMP_COUNT = 10;

interface Dial {
  readonly context: CanvasRenderingContext2D;
  readonly radius: number;
}

// clears it and puts the origin in its middle, null while it is hidden
function openDial(selector: string): Dial | null {
  const canvas = query<HTMLCanvasElement>(selector);
  const context = canvas.getContext('2d');
  const size = canvas.clientWidth;
  if (!context || !size) return null;
  const pixels = Math.round(size * devicePixelRatio);
  if (canvas.width !== pixels) canvas.width = canvas.height = pixels;
  context.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, pixels / 2, pixels / 2);
  context.clearRect(-size, -size, size * 2, size * 2);
  context.font = FONT;
  return { context, radius: size / 2 - 2 };
}

function strokeCircle({ context }: Dial, radius: number, color: string): void {
  context.strokeStyle = color;
  context.beginPath();
  context.arc(0, 0, radius, 0, 2 * Math.PI);
  context.stroke();
}

// The nose is in the middle, what is behind the ship lies at the edge.
function drawScanner(contacts: readonly ScannerContact[]): void {
  const dial = openDial('#scanner');
  if (!dial) return;
  const { context, radius } = dial;
  for (const share of [WINDOW_ANGLE / Math.PI, 0.5, 1]) strokeCircle(dial, radius * share, DIM);
  context.beginPath();
  context.moveTo(-radius, 0);
  context.lineTo(radius, 0);
  context.moveTo(0, -radius);
  context.lineTo(0, radius);
  context.stroke();

  const usedPlaces: { x: number; y: number; width: number }[] = [];
  for (const { name, color, direction } of contacts) {
    const distance = (Math.acos(Math.max(-1, Math.min(1, -direction.z))) / Math.PI) * radius;
    const angle = Math.atan2(direction.y, direction.x);
    const x = Math.cos(angle) * distance;
    const y = -Math.sin(angle) * distance;
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, 3, 0, 2 * Math.PI);
    context.fill();
    const width = context.measureText(name).width;
    const place = { x: x + 6 + width > radius ? x - 6 - width : x + 6, y, width };
    const isTaken = usedPlaces.some(
      (used) => Math.abs(used.y - y) < NAME_HEIGHT && used.x < place.x + width && place.x < used.x + used.width,
    );
    if (isTaken) continue;
    usedPlaces.push(place);
    context.fillText(name, place.x, y + 4);
  }
}

// how the ship lies in the plane of the planets
function drawHorizon({ up }: ShipInstruments): void {
  const dial = openDial('#attitude');
  if (!dial) return;
  const { context, radius } = dial;
  const pitch = Math.asin(Math.max(-1, Math.min(1, -up.z)));
  context.save();
  context.beginPath();
  context.arc(0, 0, radius, 0, 2 * Math.PI);
  context.clip();
  context.rotate(-Math.atan2(up.x, up.y));
  const horizonY = (pitch / (Math.PI / 2)) * radius;
  context.fillStyle = '#123a58';
  context.fillRect(-radius * 2, -radius * 4, radius * 4, radius * 4 + horizonY);
  context.fillStyle = '#4a2a1f';
  context.fillRect(-radius * 2, horizonY, radius * 4, radius * 4);
  context.strokeStyle = 'rgba(255,255,255,.55)';
  context.beginPath();
  for (const step of [-2, -1, 0, 1, 2]) {
    const y = horizonY + (step * radius) / 3;
    const half = step === 0 ? radius : radius * 0.22;
    context.moveTo(-half, y);
    context.lineTo(half, y);
  }
  context.stroke();
  context.restore();
  strokeCircle(dial, radius, DIM);
  context.strokeStyle = '#ffb35c';
  context.lineWidth = 2.5;
  context.beginPath();
  context.moveTo(-radius * 0.5, 0);
  context.lineTo(-radius * 0.18, 0);
  context.lineTo(0, radius * 0.12);
  context.lineTo(radius * 0.18, 0);
  context.lineTo(radius * 0.5, 0);
  context.stroke();
  context.lineWidth = 1;
}

function drawThrust({ thrust, boost }: ShipInstruments): void {
  const amount = Math.abs(thrust);
  const lamps = query('#thrust-lamps').children;
  for (let i = 0; i < lamps.length; i++) lamps[i].classList.toggle('on', (i + 0.5) / LAMP_COUNT < amount);
  query('#turbo-lamp').classList.toggle('on', boost > 0.5);
  query('#reverse-lamp').classList.toggle('on', thrust < -0.1);
}

// the frame of the window and the console in front of the seat
export function createCockpit(): {
  refresh(isShown: boolean): void;
  showInstruments(instruments: ShipInstruments): void;
} {
  query('#thrust-lamps').append(...Array.from({ length: LAMP_COUNT }, () => document.createElement('i')));
  return {
    refresh: (isShown) => void (query('#cockpit').hidden = !isShown),
    showInstruments(instruments) {
      const { speedKmh, placeDistanceKm, contacts } = instruments;
      query('#cockpit-speed').textContent = formatSpeed(speedKmh);
      query('#cockpit-light').textContent = formatLightSpeed(speedKmh);
      query('#cockpit-height').textContent = `${formatPlace(instruments)} · ${formatDistance(placeDistanceKm)}`;
      query('#cockpit-screen').style.borderColor = instruments.boost > 0.5 ? '#ff8a5c' : BRIGHT;
      drawScanner(contacts);
      drawHorizon(instruments);
      drawThrust(instruments);
    },
  };
}
