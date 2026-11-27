// The proximity gate. Pure functions, no React and no React Native imports, so
// this file runs under plain node and is covered by gate.test.js.
//
// Requirement 3. The thresholds are product numbers, not demo numbers: 15 m is
// chosen against real GPS accuracy under tree cover, which is where the example
// capsule is.

export type Coord = { lat: number; lng: number };
export type Stage = 'sealed' | 'inReach' | 'atSpot';

export const IN_REACH_M = 1000;
export const AT_SPOT_M = 15;

/** How far past a threshold you must drift back before the stage gives way.
 *  Without this the stage chatters while the phone sits still, because a GPS
 *  fix wanders by a few metres on its own. */
export const HYSTERESIS = 1.35;

const R = 6371000; // mean earth radius, metres
const rad = (d: number) => (d * Math.PI) / 180;

export function haversineMetres(a: Coord, b: Coord): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
}

/** Stateless classification. Used for first paint and in tests. */
export function stageFor(distanceM: number): Stage {
  if (distanceM <= AT_SPOT_M) return 'atSpot';
  if (distanceM <= IN_REACH_M) return 'inReach';
  return 'sealed';
}

/** Classification that will not flicker, given the stage we are already in. */
export function nextStage(prev: Stage | null, distanceM: number): Stage {
  if (prev === null) return stageFor(distanceM);
  if (prev === 'atSpot' && distanceM <= AT_SPOT_M * HYSTERESIS) return 'atSpot';
  if (prev === 'inReach' && distanceM <= IN_REACH_M * HYSTERESIS && distanceM > AT_SPOT_M) {
    return 'inReach';
  }
  return stageFor(distanceM);
}

/** What the screen prints. Metres below a kilometre, one decimal above it. */
export function formatDistance(distanceM: number): string {
  if (distanceM < 1000) return `${Math.round(distanceM)} m`;
  return `${(distanceM / 1000).toFixed(1)} km`;
}

/** Which of the three ladder steps are unlocked at a given stage. Step 3 needs
 *  the retake, so the gate alone never unlocks it. */
export function stepsUnlocked(stage: Stage, bothPresent: boolean): 0 | 1 | 2 {
  if (stage === 'sealed') return 0;
  if (stage === 'inReach') return 1;
  return bothPresent ? 2 : 1;
}
