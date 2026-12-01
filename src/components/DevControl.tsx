import React, { useEffect, useState } from 'react';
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

export function DevControl({
  capsules, near, onShow, showing,
}: {
  capsules: Capsule[];
  near: Capsule;
  /** The two reference screens. They are not part of the story, so they live
   *  in here rather than on a bar across the bottom of the app. */
  onShow: (what: 'styles' | 'proof' | 'app') => void;
  showing: 'styles' | 'proof' | 'app';
}) {
  const { accuracyM, mode, permission, setMode, setManualNear } = usePosition();
  const { distanceM, stage } = useDistanceTo(near.coord);
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState<Capsule>(near);

  // Follow the capsule you have open. This was set once, on first render, so
  // after opening a second capsule the presets still measured from the first
  // one: choosing "5.2 km" put you 5.2 km from a capsule you were not looking
  // at, and the one you were looking at then showed some unrelated distance.
  useEffect(() => { setTarget(near); }, [near.id]);

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        style={{ paddingHorizontal: GUT, paddingVertical: 7, backgroundColor: T.ink }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Type role="meta" color="glassFog">
            {mode === 'gps' ? 'WHERE YOU ARE, FROM GPS' : 'WHERE YOU ARE, SET BY HAND'}
          </Type>
          <Type role="meta" color="glassFog">
            {mode === 'gps' && accuracyM != null ? `accurate to ${Math.round(accuracyM)} m` : 'tap to move'}
          </Type>
        </View>
        <Type role="label" color="surface" style={{ marginTop: 2 }}>
          {formatDistance(distanceM)} from {near.short}
          <Type role="meta" color="glassFog">
            {'   '}
            {stage === 'sealed' ? 'too far, still sealed'
              : stage === 'inReach' ? 'in reach'
              : 'at the spot'}
          </Type>
        </Type>
      </Pressable>

      <Modal visible={open} animationType="slide" transparent onRequestClose={() => setOpen(false)}>
        <Pressable style={{ flex: 1, backgroundColor: '#1C232199' }} onPress={() => setOpen(false)} />
        <View style={{ backgroundColor: T.surface, padding: GUT, borderTopWidth: 1, borderTopColor: T.line }}>
          <Type role="head">Move yourself</Type>
          <Type role="label" color="glassEdge" style={{ marginTop: 6 }}>
            Distances below are from {target.short}
          </Type>
          <Type role="meta" color="inkMuted" style={{ marginTop: 4, marginBottom: 12 }}>
            Stands you a chosen distance from a chosen capsule, instead of
            walking there. Everything else in the app then behaves exactly as
            it would from a real fix. This strip is for demonstrating indoors;
            it is not part of the app.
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

          <View style={{ height: 1, backgroundColor: T.line, marginVertical: 18 }} />

          <Type role="meta" color="inkMuted" style={{ marginBottom: 10 }}>
            REFERENCE, NOT PART OF THE APP
          </Type>

          {showing !== 'app' && (
            <Pressable
              onPress={() => { onShow('app'); setOpen(false); }}
              style={{ paddingVertical: 12, paddingHorizontal: 14, marginBottom: 8, backgroundColor: T.wax }}
            >
              <Type role="label" color="surface">Back to the app</Type>
            </Pressable>
          )}

          {([
            ['styles', 'Style guide', 'Every colour, type role and icon in one place'],
            ['proof', 'What the database returned', 'The raw response, to show the sealed cards are withheld'],
          ] as const).map(([key, label, note]) => (
            <Pressable
              key={key}
              onPress={() => { onShow(key); setOpen(false); }}
              style={{
                paddingVertical: 12, paddingHorizontal: 14, marginBottom: 8,
                backgroundColor: showing === key ? T.glassEdge : T.paper,
                borderWidth: 1, borderColor: showing === key ? T.glassEdge : T.line,
              }}
            >
              <Type role="label" color={showing === key ? 'surface' : 'ink'}>{label}</Type>
              <Type role="meta" color={showing === key ? 'glassFog' : 'inkMuted'}>{note}</Type>
            </Pressable>
          ))}
        </View>
      </Modal>
    </>
  );
}
