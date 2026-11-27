import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import * as Location from 'expo-location';
import { Coord, Stage, haversineMetres, nextStage } from './gate';

/** Where the distance to a capsule comes from.
 *
 *  'gps'    reads the phone's real position with expo-location.
 *  'manual' takes the distance from a control set by hand.
 *
 *  Everything downstream of the `distanceM` this publishes is identical in both
 *  modes, so swapping the source changes nothing about how the app behaves.
 *  Manual is the default because GPS cannot resolve room-scale distance
 *  indoors, where it falls back to wifi positioning and tens of metres. */
export type Mode = 'gps' | 'manual';
export type Permission = 'unknown' | 'granted' | 'denied';

type Value = {
  capsule: Coord;
  distanceM: number;
  accuracyM: number | null;
  stage: Stage;
  mode: Mode;
  permission: Permission;
  setMode: (m: Mode) => void;
  setManualDistance: (m: number) => void;
};

const Ctx = createContext<Value | null>(null);

export function usePosition(): Value {
  const v = useContext(Ctx);
  if (!v) throw new Error('usePosition must be used inside PositionProvider');
  return v;
}

export function PositionProvider({
  capsule,
  children,
  initialMode = 'manual',
  initialDistanceM = 1200,
}: {
  capsule: Coord;
  children: React.ReactNode;
  initialMode?: Mode;
  initialDistanceM?: number;
}) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [distanceM, setDistanceM] = useState(initialDistanceM);
  const [accuracyM, setAccuracyM] = useState<number | null>(null);
  const [permission, setPermission] = useState<Permission>('unknown');
  const [stage, setStage] = useState<Stage>(() => nextStage(null, initialDistanceM));

  // The stage is computed with hysteresis, so it needs the stage it is leaving.
  const prevStage = useRef<Stage | null>(null);
  useEffect(() => {
    const s = nextStage(prevStage.current, distanceM);
    prevStage.current = s;
    setStage(s);
  }, [distanceM]);

  const setManualDistance = useCallback((m: number) => {
    setMode('manual');
    setAccuracyM(null);
    setDistanceM(Math.max(0, m));
  }, []);

  // Only subscribes while mode is 'gps', so nothing waits on a fix it does not
  // need.
  useEffect(() => {
    if (mode !== 'gps') return;
    let sub: Location.LocationSubscription | null = null;
    let cancelled = false;

    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (cancelled) return;
      if (status !== 'granted') {
        setPermission('denied');
        setMode('manual');
        return;
      }
      setPermission('granted');
      sub = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.BestForNavigation, distanceInterval: 1, timeInterval: 1000 },
        (pos) => {
          setDistanceM(haversineMetres({ lat: pos.coords.latitude, lng: pos.coords.longitude }, capsule));
          setAccuracyM(pos.coords.accuracy ?? null);
        },
      );
    })();

    return () => {
      cancelled = true;
      sub?.remove();
    };
  }, [mode, capsule]);

  return (
    <Ctx.Provider
      value={{ capsule, distanceM, accuracyM, stage, mode, permission, setMode, setManualDistance }}
    >
      {children}
    </Ctx.Provider>
  );
}
