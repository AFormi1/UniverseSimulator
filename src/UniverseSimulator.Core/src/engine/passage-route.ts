import type { Passage } from './level';

// the shortest way from one level to another
export function findPassageRoute(passages: readonly Passage[], fromLevelId: string, toLevelId: string): Passage[] {
  const routes = new Map<string, Passage[]>([[fromLevelId, []]]);
  // the map grows while it is walked through, so the nearest levels come first
  for (const [levelId, route] of routes) {
    if (levelId === toLevelId) return route;
    for (const passage of passages) {
      if (passage.fromLevelId === levelId && !routes.has(passage.toLevelId)) {
        routes.set(passage.toLevelId, [...route, passage]);
      }
    }
  }
  throw new Error(`No way from ${fromLevelId} to ${toLevelId}`);
}

// what has to be in the middle of the view so that both levels show the same place
export function gateTargetId(passages: readonly Passage[], passage: Passage): string {
  if (passage.aroundTargetId !== undefined) return passage.aroundTargetId;
  const wayBack = passages.find(
    ({ fromLevelId, toLevelId }) => fromLevelId === passage.toLevelId && toLevelId === passage.fromLevelId,
  );
  if (!wayBack) throw new Error(`No way back from ${passage.toLevelId}`);
  return wayBack.toTargetId;
}
