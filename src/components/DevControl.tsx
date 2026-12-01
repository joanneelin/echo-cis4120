import React, { useState } from 'react';
import { View, Pressable, Modal } from 'react-native';
import { Type } from './Type';
import { T, GUT } from '../theme';
import { usePosition } from '../location/PositionProvider';
import { useDistanceTo } from '../location/useDistance';
import { formatDistance } from '../location/gate';
import type { Capsule } from '../data/capsules';

/** Sets the distance the app reads, standing in for the GPS.
 *
 *  Nothing downstream knows or cares whether the number came from here or from
 *  the sensor, so the app behaves identically either way. Useful indoors, where
 *  a real fix is accurate to tens of metres at best. */
const PRESETS: [string, number][] = [
  ['5.2 km', 5200],
  ['1.2 km', 1200],
  ['240 m', 240],
  ['40 m', 40],
  ['8 m', 8],
];

export function DevControl({ capsules, near }: { capsules: Capsule[]; near: Capsule }) {
  const { accuracyM, mode, permission, setMode, setManualNear } = usePosition();
  const { distanceM, stage } = useDistanceTo(near.coord);
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState<Capsule>(near);

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        style={{
          flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
          paddingHorizontal: GUT, paddingVertical: 8,
          backgroundColor: T.ink,
        }}
      >
        <Type role="meta" color="surface">
          {mode === 'gps' ? 'GPS' : 'by hand'}  {formatDistance(distanceM)} from {near.short}  {stage}
        </Type>
        <Type role="meta" color="glassFog">
          {mode === 'gps' && accuracyM != null ? `±${Math.round(accuracyM)} m` : 'tap to change'}
        </Type>
      </Pressable>

      <Modal visible={open} animationType="slide" transparent onRequestClose={() => setOpen(false)}>
        <Pressable style={{ flex: 1, backgroundColor: '#1C232199' }} onPress={() => setOpen(false)} />
        <View style={{ backgroundColor: T.surface, padding: GUT, borderTopWidth: 1, borderTopColor: T.line }}>
          <Type role="head">Where you are standing</Type>
          <Type role="meta" color="inkMuted" style={{ marginTop: 4, marginBottom: 12 }}>
            Puts you a chosen distance from a chosen capsule. Every other
            distance in the app is then worked out from that, the same way it
            would be from a real fix.
          </Type>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 14 }}>
            {capsules.map((c) => (
              <Pressable
                key={c.id}
                onPress={() => setTarget(c)}
                style={{
                  marginRight: 8, marginBottom: 8, paddingVertical: 7, paddingHorizontal: 12,
                  backgroundColor: target.id === c.id ? T.glassEdge : T.paper,
                  borderWidth: 1, borderColor: target.id === c.id ? T.glassEdge : T.line,
                }}
              >
                <Type role="meta" color={target.id === c.id ? 'surface' : 'inkMuted'}>{c.short}</Type>
              </Pressable>
            ))}
          </View>

          {PRESETS.map(([label, m]) => {
            const active = mode === 'manual' && target.id === near.id && Math.round(distanceM) === m;
            return (
              <Pressable
                key={label}
                onPress={() => { setManualNear(target.coord, m); setOpen(false); }}
                style={{
                  paddingVertical: 12, paddingHorizontal: 14, marginBottom: 8,
                  backgroundColor: active ? T.glassEdge : T.paper,
                  borderWidth: 1, borderColor: active ? T.glassEdge : T.line,
                }}
              >
                <Type role="label" color={active ? 'surface' : 'ink'}>{label}</Type>
                <Type role="meta" color={active ? 'glassFog' : 'inkMuted'}>
                  from {target.short} · {m > 1000 ? 'sealed' : m > 15 ? 'in reach' : 'at the spot'}
                </Type>
              </Pressable>
            );
          })}

          <Pressable
            onPress={() => { setMode('gps'); setOpen(false); }}
            style={{
              paddingVertical: 12, paddingHorizontal: 14, marginTop: 6,
              backgroundColor: mode === 'gps' ? T.glassEdge : T.paper,
              borderWidth: 1, borderColor: mode === 'gps' ? T.glassEdge : T.line,
            }}
          >
            <Type role="label" color={mode === 'gps' ? 'surface' : 'ink'}>Use the real GPS</Type>
            <Type role="meta" color={mode === 'gps' ? 'glassFog' : 'inkMuted'}>
              {permission === 'denied'
                ? 'permission was denied, check Settings'
                : 'accurate outdoors. Expect tens of metres of error indoors'}
            </Type>
          </Pressable>
        </View>
      </Modal>
    </>
  );
}
