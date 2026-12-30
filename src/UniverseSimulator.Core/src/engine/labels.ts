import { Vector3, type PerspectiveCamera } from 'three';
import type { LevelLabel } from './level';
import { projectToClip } from './projection';

const LINE_HEIGHT = 17;
const PICK_RADIUS = 34;
// objects larger than this on the screen need no label
const MAX_LABELLED_RADIUS = 110;
// from this size on the name of the focused object stands above it
const MIN_NAMED_ABOVE_RADIUS = 26;
const GAP_ABOVE = 16;
// by how many lines a name may move next to its parent, and in a ship, where no name may go missing
const LINE_SHIFTS = [0, -1, 1];
const SHIP_LINE_SHIFTS = [0, -1, 1, -2, 2, -3, 3, -4, 4];

export interface ScreenPoint {
  x: number;
  y: number;
}

interface PlacedLabel {
  readonly label: LevelLabel;
  readonly element: HTMLDivElement;
  anchor: ScreenPoint | null;
  // left edge of the text
  textLeft: number;
  pixelRadius: number;
  cameraDistance: number;
  // in lines
  lineShift: number;
  // behind the disc of another object
  isCovered: boolean;
}

interface LabelView {
  readonly width: number;
  readonly height: number;
  // covered by the controls at the top
  readonly topInset: number;
  readonly focusId: string;
  readonly isShipFlying: boolean;
  // the target of the ship
  readonly markedId: string | null;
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
      return { label, element, anchor: null, textLeft: 0, pixelRadius: 0, cameraDistance: 0, lineShift: 0, isCovered: false };
    });
  }

  // labels are placed in order, the focused one and its parent's first, and hidden where they would overlap
  draw(camera: PerspectiveCamera, { width, height, topInset, focusId, isShipFlying, markedId }: LabelView): void {
    const used: (ScreenPoint & { width: number })[] = [];
    const focusParentId = this.placed.find(({ label }) => label.targetId === focusId)?.label.parentTargetId;
    const priorityOf = ({ label: { targetId } }: PlacedLabel): number => {
      if (targetId === null) return 0;
      if (targetId === focusParentId) return 2;
      return targetId === focusId ? 1 : 0;
    };
    const ordered = [...this.placed].sort((a, b) => priorityOf(b) - priorityOf(a));
    // pixels per unit at depth 1
    const magnification = (camera.projectionMatrix.elements[5] * height) / 2;
    for (const placed of ordered) {
      const point = this.projected.copy(placed.label.position);
      const depth = projectToClip(point, camera);
      placed.anchor = depth === null ? null : { x: ((point.x + 1) * width) / 2, y: ((1 - point.y) * height) / 2 };
      placed.pixelRadius = depth === null ? 0 : (placed.label.radius / depth) * magnification;
      placed.cameraDistance = placed.label.position.distanceTo(camera.position);
    }
    for (const placed of ordered) placed.isCovered = this.isCovered(placed);
    for (const placed of ordered) {
      const { label, element, anchor, pixelRadius } = placed;
      element.classList.toggle('marked', markedId !== null && label.targetId === markedId);
      const isNamedAbove =
        (label.targetId === focusId && pixelRadius > MIN_NAMED_ABOVE_RADIUS) ||
        (isShipFlying && pixelRadius >= MAX_LABELLED_RADIUS);
      if (anchor && isNamedAbove) {
        const halfWidth = label.width / 2;
        const middle = isShipFlying ? Math.max(halfWidth, Math.min(width - halfWidth, anchor.x)) : anchor.x;
        const point = { x: middle - halfWidth, y: Math.max(topInset, anchor.y - pixelRadius - GAP_ABOVE) };
        const isOnScreen =
          Math.abs(anchor.x - width / 2) < width / 2 + pixelRadius &&
          Math.abs(anchor.y - height / 2) < height / 2 + pixelRadius;
        const isShown = label.isVisible && (!isShipFlying || (isOnScreen && !placed.isCovered));
        placed.textLeft = point.x;
        // the name of its parent makes room for it
        if (isShown) used.push({ ...point, width: label.width });
        element.classList.remove('left', 'shifted', 'moved');
        element.classList.add('big', 'above');
        element.style.transform = `translate(calc(${middle.toFixed(1)}px - 50%),${(point.y - 10).toFixed(1)}px)`;
        element.style.visibility = isShown ? 'visible' : 'hidden';
        element.style.opacity = isShown ? '1' : '0';
        continue;
      }
      element.classList.remove('above');
      const isBig = pixelRadius > 3;
      element.classList.toggle('big', isBig);
      // the text points away from the parent, so the two labels stay apart
      const parentAnchor = label.parentTargetId && this.anchorOf(label.parentTargetId);
      const offset = isBig ? pixelRadius * 0.75 : 0;
      const leftX = anchor && anchor.x - offset - label.width;
      const rightX = anchor && anchor.x + offset;
      const fitsLeft = leftX !== null && leftX >= 0;
      const fitsRight = rightX !== null && rightX + label.width <= width;
      const prefersLeft = !!anchor && !!parentAnchor && anchor.x < parentAnchor.x;
      // unless the screen ends there
      const isOnLeft = prefersLeft ? fitsLeft || !fitsRight : fitsLeft && !fitsRight;
      element.classList.toggle('left', isOnLeft);
      const point = anchor && { x: isOnLeft ? leftX! : rightX!, y: anchor.y };
      if (point) placed.textLeft = point.x;
      const isFree = (y: number): boolean =>
        !!point &&
        !used.some(
          (other) =>
            Math.abs(other.y - y) < LINE_HEIGHT &&
            point.x < other.x + other.width &&
            other.x < point.x + label.width,
        );
      // the previous place comes first in a ship, so that the names do not jump
      const lineShifts = isShipFlying ? [placed.lineShift, ...SHIP_LINE_SHIFTS] : parentAnchor ? LINE_SHIFTS : [0];
      const lineShift = point ? lineShifts.find((shift) => isFree(point.y + shift * LINE_HEIGHT)) : undefined;
      placed.lineShift = lineShift ?? 0;
      const isShown =
        label.isVisible &&
        !placed.isCovered &&
        lineShift !== undefined &&
        pixelRadius < MAX_LABELLED_RADIUS &&
        point !== null &&
        point.x > -20 &&
        point.x < width &&
        point.y > 0 &&
        point.y < height;
      if (isShown) {
        point.y += lineShift * LINE_HEIGHT;
        element.classList.toggle('shifted', lineShift !== 0 && !isShipFlying);
        element.classList.toggle('moved', lineShift !== 0 && isShipFlying);
        element.style.setProperty('--shift', `${lineShift * LINE_HEIGHT}px`);
        used.push({ ...point, width: label.width });
        const x = isOnLeft ? `calc(${(point.x + label.width).toFixed(1)}px - 100%)` : `${point.x.toFixed(1)}px`;
        element.style.transform = `translate(${x},${(point.y - 10).toFixed(1)}px)`;
      }
      element.style.visibility = isShown ? 'visible' : 'hidden';
      element.style.opacity = isShown ? '1' : '0';
    }
  }

  // id of the object or label under the pointer
  pick(x: number, y: number): string | null {
    let bestDistance = PICK_RADIUS;
    let targetId: string | null = null;
    for (const { label, element, anchor, textLeft, pixelRadius, isCovered } of this.placed) {
      if (!anchor || !label.isVisible || isCovered || label.targetId === null) continue;
      const isOnText =
        x > textLeft &&
        x < textLeft + label.width &&
        Math.abs(y - anchor.y) < 16 &&
        element.style.visibility === 'visible';
      // inside the disc of a large body the distance is 0 at the centre and 1 at the edge
      const centerDistance = Math.hypot(anchor.x - x, anchor.y - y);
      const isOnDisc = centerDistance < pixelRadius;
      const distance = isOnText ? 0 : isOnDisc ? centerDistance / pixelRadius : centerDistance;
      if (distance < bestDistance) {
        bestDistance = distance;
        targetId = label.targetId;
      }
    }
    return targetId;
  }

  private isCovered({ anchor, cameraDistance }: PlacedLabel): boolean {
    return (
      !!anchor &&
      this.placed.some(
        (other) =>
          other.anchor &&
          other.label.isVisible &&
          other.cameraDistance < cameraDistance &&
          Math.hypot(other.anchor.x - anchor.x, other.anchor.y - anchor.y) < other.pixelRadius,
      )
    );
  }

  private anchorOf(targetId: string): ScreenPoint | null {
    return this.placed.find(({ label }) => label.targetId === targetId)?.anchor ?? null;
  }
}
