import React, { useState } from 'react';
import { View, Pressable, Modal } from 'react-native';
import { Type } from './Type';
import { T, GUT } from '../theme';
import { usePosition } from '../location/PositionProvider';
import { formatDistance } from '../location/gate';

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

export function DevControl() {
  const { distanceM, accuracyM, mode, stage, permission, setMode, setManualDistance } = usePosition();
  const [open, setOpen] = useState(false);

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
          {mode === 'gps' ? 'GPS' : 'set by hand'}  {formatDistance(distanceM)}  {stage}
        </Type>
        <Type role="meta" color="glassFog">
          {mode === 'gps' && accuracyM != null ? `±${Math.round(accuracyM)} m` : 'tap to change'}
        </Type>
      </Pressable>

      <Modal visible={open} animationType="slide" transparent onRequestClose={() => setOpen(false)}>
        <Pressable style={{ flex: 1, backgroundColor: '#1C232199' }} onPress={() => setOpen(false)} />
        <View style={{ backgroundColor: T.surface, padding: GUT, borderTopWidth: 1, borderTopColor: T.line }}>
          <Type role="head">Position source</Type>
          <Type role="meta" color="inkMuted" style={{ marginTop: 4, marginBottom: 14 }}>
            Everything past this number behaves the same either way. GPS cannot
            resolve room-scale distance indoors, so set it by hand in here.
          </Type>

          {PRESETS.map(([label, m]) => {
            const active = mode === 'manual' && Math.round(distanceM) === m;
            return (
              <Pressable
                key={label}
                onPress={() => { setManualDistance(m); setOpen(false); }}
                style={{
                  paddingVertical: 12, paddingHorizontal: 14, marginBottom: 8,
                  backgroundColor: active ? T.glassEdge : T.paper,
                  borderWidth: 1, borderColor: active ? T.glassEdge : T.line,
                }}
              >
                <Type role="label" color={active ? 'surface' : 'ink'}>{label}</Type>
                <Type role="meta" color={active ? 'glassFog' : 'inkMuted'}>
                  {m > 1000 ? 'sealed' : m > 15 ? 'in reach' : 'at the spot'}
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
