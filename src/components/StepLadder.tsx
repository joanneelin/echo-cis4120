import React from 'react';
import { View } from 'react-native';
import { Type } from './Type';
import { Padlock } from './Icon';
import { T, GUT } from '../theme';

const steps = (solo: boolean): [string, string][] => [
  ['Within 1 km', 'You see it is there'],
  [solo ? 'Standing at the spot' : 'Both of you at the spot', 'The glass clears'],
  ['Retake the photo', 'The lock opens'],
];

/** The three unlock conditions, always visible. Locked states need no error
 *  message because the screen shows the condition rather than complaining. */
export function StepLadder({ done, solo }: { done: 0 | 1 | 2 | 3; solo?: boolean }) {
  return (
    <View style={{ marginHorizontal: GUT, backgroundColor: T.surface, borderWidth: 1, borderColor: T.line }}>
      {steps(Boolean(solo)).map(([label, payoff], i) => {
        const isDone = i < done;
        return (
          <View
            key={i}
            style={{
              flexDirection: 'row', alignItems: 'center',
              paddingVertical: 14, paddingHorizontal: 16,
              borderTopWidth: i === 0 ? 0 : 1, borderTopColor: T.line,
            }}
          >
            <View
              style={{
                width: 26, height: 26, alignItems: 'center', justifyContent: 'center',
                backgroundColor: isDone ? T.glassEdge : T.surface,
                borderWidth: isDone ? 0 : 1.5, borderColor: T.line,
              }}
            >
              <Type role="num" color={isDone ? 'surface' : 'inkMuted'}>{String(i + 1)}</Type>
            </View>
            <View style={{ flex: 1, marginLeft: 18 }}>
              <Type role="label" color={isDone ? 'ink' : 'inkMuted'}>{label}</Type>
              <Type role="meta" color="inkMuted">{payoff}</Type>
            </View>
            <Padlock width={17} shut={!isDone} color={isDone ? 'glassEdge' : 'line'} />
          </View>
        );
      })}
    </View>
  );
}

/** A tick for someone who is here. */
export function Presence({ label }: { label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
      <View style={{ width: 16, alignItems: 'center' }}>
        <Type role="num" color="glassEdge">✓</Type>
      </View>
      <Type role="meta" color="glassEdge" style={{ marginLeft: 8 }}>{label}</Type>
    </View>
  );
}

/** An open ring for someone who is not. Deliberately not a tick and not red,
 *  so a person who has not arrived can never be misread as one who has, and
 *  their absence never reads as an error. */
export function Absence({ label }: { label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
      <View style={{ width: 16, alignItems: 'center' }}>
        <View style={{ width: 14, height: 14, borderRadius: 7, borderWidth: 1.6, borderColor: T.inkMuted }} />
      </View>
      <Type role="meta" color="inkMuted" style={{ marginLeft: 8 }}>{label}</Type>
    </View>
  );
}
