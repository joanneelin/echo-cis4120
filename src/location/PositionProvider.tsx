import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import * as Location from 'expo-location';
import { Coord, offsetNorth } from './gate';

/** Where the device is. One coordinate, published once, and every screen works
 *  out its own distance from it.
 *
 *  It used to publish the distance to a single hardcoded capsule, which meant
 *  the app could not compare two capsules at all: whichever was first in the
 *  list was called the nearest, whatever the coordinates said.
 *
 *  'gps'    reads the real position with expo-location.
 *  'manual' places the device a chosen distance from a chosen point, which is
 *           how the three stages get demonstrated indoors, where GPS falls
 *           back to wifi positioning and tens of metres of error. */
export type Mode = 'gps' | 'manual';
export type Permission = 'unknown' | 'granted' | 'denied';

type Value = {
  position: Coord;
  accuracyM: number | null;
  mode: Mode;
  permission: Permission;
  setMode: (m: Mode) => void;
  /** Stand the device this many metres from a point. Switches to manual. */
  setManualNear: (target: Coord, metres: number) => void;
};

const Ctx = createContext<Value | null>(null);

export function usePosition(): Value {
  const v = useContext(Ctx);
  if (!v) throw new Error('usePosition must be used inside PositionProvider');
  return v;
}

export function PositionProvider({
  children, initialNear, initialDistanceM = 1200, initialMode = 'manual',
}: {
  children: React.ReactNode;
  /** Where the manual position starts out, usually the demo capsule. */
  initialNear: Coord;
  initialDistanceM?: number;
  initialMode?: Mode;
}) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [position, setPosition] = useState<Coord>(() => offsetNorth(initialNear, initialDistanceM));
  const [accuracyM, setAccuracyM] = useState<number | null>(null);
  const [permission, setPermission] = useState<Permission>('unknown');

  const setManualNear = useCallback((target: Coord, metres: number) => {
    setMode('manual');
    setAccuracyM(null);
    setPosition(offsetNorth(target, metres));
  }, []);

  useEffect(() => {
    if (mode !== 'gps') return;
    let sub: Location.LocationSubscription | null = null;
    let cancelled = false;

    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (cancelled) return;
      if (status !== 'granted') { setPermission('denied'); setMode('manual'); return; }
      setPermission('granted');
      sub = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.BestForNavigation, distanceInterval: 1, timeInterval: 1000 },
        (pos) => {
          setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          setAccuracyM(pos.coords.accuracy ?? null);
        },
      );
    })();

    return () => { cancelled = true; sub?.remove(); };
  }, [mode]);

  return (
    <Ctx.Provider value={{ position, accuracyM, mode, permission, setMode, setManualNear }}>
      {children}
    </Ctx.Provider>
  );
}
