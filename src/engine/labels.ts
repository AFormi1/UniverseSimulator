import { Vector3, type PerspectiveCamera } from 'three';
import type { LevelLabel } from './level';

const LINE_HEIGHT = 17;
const PICK_RADIUS = 34;
// objects larger than this on the screen need no label, the focused one is named elsewhere
const MAX_LABELLED_RADIUS = 110;
const MAX_LABELLED_FOCUS_RADIUS = 26;

interface ScreenPoint {
  x: number;
  y: number;
}

interface PlacedLabel {
  readonly label: LevelLabel;
  readonly element: HTMLDivElement;
  anchor: ScreenPoint | null;
}

export class LabelLayer {
  private readonly placed: PlacedLabel[];
  private readonly projected = new Vector3();

  constructor(container: HTMLElement, labels: readonly LevelLabel[]) {
    this.placed = labels.map((label) => {
      const element = container.appendChild(document.createElement('div'));
      element.textContent = label.text;
      if (label.color) element.style.setProperty('--c', label.color);
      if (label.className) element.className = label.className;
      return { label, element, anchor: null };
    });
  }

  // labels are placed in order, the focused one first, and hidden where they would overlap
  draw(camera: PerspectiveCamera, width: number, height: number, focusId: string): void {
    const used: (ScreenPoint & { width: number })[] = [];
    const ordered = [...this.placed].sort(
      (a, b) => Number(b.label.targetId === focusId) - Number(a.label.targetId === focusId),
    );
    for (const placed of ordered) {
      const { label, element } = placed;
      const anchor = this.project(label.position, camera, width, height);
      placed.anchor = anchor;
      const pixelRadius = (label.radius / label.position.distanceTo(camera.position)) * height * 1.2;
      const isBig = pixelRadius > 3;
      element.classList.toggle('big', isBig);
      const point = anchor && { x: anchor.x + (isBig ? pixelRadius * 0.75 : 0), y: anchor.y };
      const isShown =
        label.isVisible &&
        pixelRadius < (label.targetId === focusId ? MAX_LABELLED_FOCUS_RADIUS : MAX_LABELLED_RADIUS) &&
        point !== null &&
        point.x > -20 &&
        point.x < width &&
        point.y > 0 &&
        point.y < height &&
        !used.some(
          (other) =>
            Math.abs(other.y - point.y) < LINE_HEIGHT &&
            point.x < other.x + other.width &&
            other.x < point.x + label.width,
        );
      if (isShown) {
        used.push({ ...point, width: label.width });
        element.style.transform = `translate(${point.x.toFixed(1)}px,${(point.y - 10).toFixed(1)}px)`;
      }
      element.style.visibility = isShown ? 'visible' : 'hidden';
    }
  }

  // id of the object or label under the pointer
  pick(x: number, y: number): string | null {
    let bestDistance = PICK_RADIUS;
    let targetId: string | null = null;
    for (const { label, element, anchor } of this.placed) {
      if (!anchor || !label.isVisible || label.targetId === null) continue;
      const isOnText =
        x > anchor.x &&
        x < anchor.x + label.width &&
        Math.abs(y - anchor.y) < 16 &&
        element.style.visibility === 'visible';
      const distance = isOnText ? 0 : Math.hypot(anchor.x - x, anchor.y - y);
      if (distance < bestDistance) {
        bestDistance = distance;
        targetId = label.targetId;
      }
    }
    return targetId;
  }

  private project(position: Vector3, camera: PerspectiveCamera, width: number, height: number): ScreenPoint | null {
    const point = this.projected.copy(position).project(camera);
    return point.z < 1 ? { x: ((point.x + 1) * width) / 2, y: ((1 - point.y) * height) / 2 } : null;
  }
}
