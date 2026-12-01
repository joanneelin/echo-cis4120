import { useEffect, useRef, useState, useMemo } from 'react';
import { Coord, Stage, haversineMetres, nextStage, stageFor } from './gate';
import { usePosition } from './PositionProvider';

/** How far the device is from one capsule, and which stage that puts it in.
 *  Hysteresis needs the stage it is leaving, which is why this is a hook and
 *  not a plain function. */
export function useDistanceTo(coord: Coord): { distanceM: number; stage: Stage } {
  const { position } = usePosition();
  const distanceM = useMemo(() => haversineMetres(position, coord), [position, coord.lat, coord.lng]);

  const prev = useRef<Stage | null>(null);
  const [stage, setStage] = useState<Stage>(() => stageFor(distanceM));

  useEffect(() => {
    const s = nextStage(prev.current, distanceM);
    prev.current = s;
    setStage(s);
  }, [distanceM]);

  return { distanceM, stage };
}

/** Every capsule with its real distance, closest first. This is what makes
 *  "closest to you" true rather than just the first row in the list. */
export function useByDistance<T extends { coord: Coord }>(items: T[]): (T & { distanceM: number })[] {
  const { position } = usePosition();
  return useMemo(
    () =>
      items
        .map((i) => ({ ...i, distanceM: haversineMetres(position, i.coord) }))
        .sort((a, b) => a.distanceM - b.distanceM),
    [items, position.lat, position.lng],
  );
}
