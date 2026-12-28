import { Line, Scene, Vector3 } from 'three';
import { CALENDAR_RATES } from '../../engine/clock';
import type { Level, LevelLabel, Moment } from '../../engine/level';
import { mix } from '../../engine/math';
import { addObject, createGeometry } from '../../engine/materials';
import { formatDate, formatNumber, formatWeekdayTime } from '../../ui/format';
import { fromGalactic, lightYears } from '../milky-way/coordinates';
import { ALPHA_CENTAURI_ID, SUN_ID } from '../milky-way/data/landmarks';
import { createLandmarkMesh } from '../milky-way/objects/landmark-mesh';
import { createLineMaterial } from '../shared/line-material';
import { LIGHT_YEAR_AU } from '../shared/units';
import { ALPHA_CENTAURI_REGION, HISTORIC_MOMENTS, MEMBERS, PLANET, PROXIMA, STAR_A, STAR_B, type Member } from './data';
import {
  PAIR_CLOSEST_MS,
  PAIR_PERIOD_MS,
  pairOffsetAu,
  PLANET_PERIOD_MS,
  planetOffsetAu,
  SHARE_A,
  SHARE_B,
} from './orbits';

// scene units, the same as in the Milky Way
const AU = lightYears(1 / LIGHT_YEAR_AU);
const REGION = { ...ALPHA_CENTAURI_REGION, radius: 27 * AU };
// the middle between A and B, not a target of its own
const HOME_ID = 'center';
// 1 year per second for the two stars, 1 day for the planet, which needs 11 days for a turn
const PAIR_RATE_INDEX = 7;
const PLANET_RATE_INDEX = 4;
const ORBIT_SEGMENTS = 256;
// a planet that turns faster than this per second only flickers
const MAX_TURNS_PER_SECOND = 2;
const PLANET_ORBIT_MAX_DISTANCE = 3 * AU;

// Kervella et al. 2017, relative to the Sun
const PAIR_POSITION = fromGalactic(315.73979, -0.685575, 4.365218);
const PROXIMA_POSITION = fromGalactic(313.9477, -1.932277, 4.242569).sub(PAIR_POSITION);

function findUpcomingMoments(timeMs: number): Moment[] {
  const halfTurns = Math.floor((timeMs - PAIR_CLOSEST_MS) / (PAIR_PERIOD_MS / 2)) + 1;
  return [halfTurns, halfTurns + 1].map((count) => {
    const momentMs = PAIR_CLOSEST_MS + (count * PAIR_PERIOD_MS) / 2;
    const distance = formatNumber(pairOffsetAu(momentMs).length());
    const title = count % 2 ? 'A und B sind am weitesten auseinander' : 'A und B kommen einander am nächsten';
    return { timeMs: momentMs, title: `${title} (${distance} AE)`, targetId: '' };
  });
}

// The neighbours of the Sun, drawn into the Milky Way but with a clock for years instead of millions of years.
export function createAlphaCentauri(galaxy: Level): Level {
  const scene = new Scene();
  // 1 = flat for the 2D view
  let flatness = 0;
  const center = new Vector3();
  let pairOffset = new Vector3();
  let planetOffset = new Vector3();

  const members = new Map(
    MEMBERS.map((member, index) => {
      const radius = member.glowRadiusAu * AU;
      const look = member === PLANET ? 'planet' : 'star';
      const mesh = createLandmarkMesh(scene, { radius, look, color: member.color }, new Vector3(), index);
      const label: LevelLabel = {
        text: member.name,
        width: member.name.length * 7.5 + 16,
        targetId: member.id,
        parentTargetId: member === PLANET ? PROXIMA.id : undefined,
        color: member.color,
        position: new Vector3(),
        radius,
        isVisible: false,
      };
      return [member.id, { member, mesh, label }];
    }),
  );
  const sunLabel: LevelLabel = {
    text: 'Unsere Sonne',
    width: 98,
    targetId: null,
    className: 'scale-mark',
    position: new Vector3(),
    // of its glow
    radius: lightYears(0.2),
    isVisible: true,
  };

  function createOrbit(member: Member, periodMs: number, offsetAuAt: (timeMs: number) => Vector3): Line {
    const points = Array.from({ length: ORBIT_SEGMENTS + 1 }, (_, i) => offsetAuAt((i / ORBIT_SEGMENTS) * periodMs));
    const geometry = createGeometry({ position: [points.flatMap((point) => point.toArray()), 3] });
    return addObject(scene, new Line(geometry, createLineMaterial(member.color)));
  }
  const pairOrbits = [
    createOrbit(STAR_A, PAIR_PERIOD_MS, (timeMs) => pairOffsetAu(timeMs).multiplyScalar(SHARE_A)),
    createOrbit(STAR_B, PAIR_PERIOD_MS, (timeMs) => pairOffsetAu(timeMs).multiplyScalar(SHARE_B)),
  ];
  const planetOrbit = createOrbit(PLANET, PLANET_PERIOD_MS, planetOffsetAu);

  const findMember = (id: string) => {
    const member = members.get(id);
    if (!member) throw new Error(`Unknown member: ${id}`);
    return member;
  };

  // from the middle between A and B
  function offsetOf(id: string): Vector3 {
    switch (id) {
      case STAR_A.id:
        return pairOffset.clone().multiplyScalar(SHARE_A * AU);
      case STAR_B.id:
        return pairOffset.clone().multiplyScalar(SHARE_B * AU);
      case PROXIMA.id:
        return PROXIMA_POSITION.clone();
      case PLANET.id:
        return PROXIMA_POSITION.clone().addScaledVector(planetOffset, AU);
      default:
        return new Vector3();
    }
  }

  function anchorOf(id: string): Vector3 {
    const offset = offsetOf(id);
    offset.y *= 1 - flatness;
    return offset.add(center);
  }

  function placeOrbit(line: Line, position: Vector3): void {
    line.position.copy(position);
    line.scale.set(AU, AU * (1 - flatness), AU);
  }

  return {
    ...galaxy,
    id: 'alpha-centauri',
    viewLabel: '3D-Ansicht von Alpha Centauri',
    scene,
    targets: MEMBERS,
    homeTargetId: HOME_ID,
    regions: [REGION],
    homeRegionId: REGION.id,
    timeline: {
      range: { minMs: Date.UTC(1600, 0, 1), maxMs: Date.UTC(2400, 0, 1) },
      rates: CALENDAR_RATES,
      initialRateIndex: PAIR_RATE_INDEX,
      hasCalendar: true,
      moments: HISTORIC_MOMENTS,
      note: REGION.note ?? '',
      describe: (timeMs) => ({ title: formatDate(timeMs), detail: formatWeekdayTime(timeMs) }),
      findUpcomingMoments,
    },
    labels: [...[...members.values()].map(({ label }) => label), sunLabel],

    rateIndexFor: (id) => (id === PROXIMA.id || id === PLANET.id ? PLANET_RATE_INDEX : PAIR_RATE_INDEX),
    updatePositions(timeMs) {
      // the galaxy stands still during a few centuries
      galaxy.updatePositions(Date.now());
      center.copy(galaxy.anchorOf(ALPHA_CENTAURI_ID, 0));
      pairOffset = pairOffsetAu(timeMs);
      planetOffset = planetOffsetAu(timeMs);
    },
    anchorOf,
    radiusOf: (id) => (id === HOME_ID ? AU : findMember(id).member.glowRadiusAu * AU),
    closeUpPose: (id, { azimuth, isNarrow }) => ({
      distance: findMember(id).member.glowRadiusAu * AU * (isNarrow ? 14 : 9),
      polarAngle: 1.2,
      azimuth,
    }),
    createFlattenTransition(isFlat) {
      const from = flatness;
      const flattenGalaxy = galaxy.createFlattenTransition(isFlat);
      return (progress) => {
        flattenGalaxy(progress);
        flatness = mix(from, isFlat ? 1 : 0, progress);
      };
    },

    updateObjects(frame) {
      // shared with other levels, so it is taken back each time
      if (galaxy.scene.parent !== scene) scene.add(galaxy.scene);
      // the landmark that stands for the whole system is not drawn
      galaxy.updateObjects({ ...frame, insideTargetId: ALPHA_CENTAURI_ID });
      const { cameraDistance, origin } = frame;
      const isPlanetTooFast = (Math.abs(frame.timeRate) * 1e3) / PLANET_PERIOD_MS > MAX_TURNS_PER_SECOND;
      for (const { member, mesh, label } of members.values()) {
        label.position.copy(anchorOf(member.id)).sub(origin);
        mesh.setPosition(label.position);
        const isDrawn =
          frame.insideTargetId !== member.id &&
          (member !== PLANET || (!isPlanetTooFast && cameraDistance < PLANET_ORBIT_MAX_DISTANCE));
        mesh.setVisibility(isDrawn ? 1 : 0);
        label.isVisible = isDrawn && cameraDistance < member.maxLabelDistanceAu * AU;
      }
      for (const line of pairOrbits) placeOrbit(line, anchorOf(HOME_ID).sub(origin));
      placeOrbit(planetOrbit, findMember(PROXIMA.id).label.position);
      planetOrbit.visible = cameraDistance < PLANET_ORBIT_MAX_DISTANCE;
      sunLabel.position.copy(galaxy.anchorOf(SUN_ID, 0)).sub(origin);
    },

    factsOf(id) {
      const { member } = findMember(id);
      if (member !== STAR_A && member !== STAR_B) return [...member.facts];
      const distance = `${formatNumber(pairOffset.length(), 1)} AE`;
      return [...member.facts, { label: member === STAR_A ? 'Abstand zu B' : 'Abstand zu A', value: distance }];
    },
    shortcutOf: () => null,
  };
}
