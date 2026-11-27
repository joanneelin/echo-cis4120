import React from 'react';
import { View } from 'react-native';
import Svg, { Rect, Path, Circle } from 'react-native-svg';
import { T } from '../theme';
import { Icon } from './Icon';
import { CapsuleState } from '../data/capsules';

/** The stylised map, ported from the plugin. No sourced tiles, so nothing to
 *  license, nothing to key, and it stays on palette. This is what replaced
 *  Mapbox once the capsule coordinates became hardcoded. */
export function MapCanvas({ width, height }: { width: number; height: number }) {
  return (
    <Svg width={width} height={height} viewBox="0 0 390 520" preserveAspectRatio="xMidYMid slice">
      <Rect width={390} height={520} fill={T.sand} />
      <Path
        d="M-10 120 H400 M-10 300 H400 M-10 430 H400 M90 -10 V530 M250 -10 V530 M330 -10 V530"
        stroke={T.line} strokeWidth={12}
      />
      <Path d="M-10 60 H400 M170 -10 V530" stroke={T.line} strokeWidth={6} />
      <Path
        d="M-10 215 C80 190 150 250 230 222 C300 198 350 232 400 214"
        stroke={T.glassFog} strokeWidth={26} fill="none"
      />
      <Path d="M250 300 L330 300 L330 430 L250 430 Z" fill={T.glassFog} fillOpacity={0.55} />
      <Path d="M90 430 L170 430 L170 520 L90 520 Z" fill={T.glassFog} fillOpacity={0.35} />
    </Svg>
  );
}

const TONE: Record<CapsuleState, 'wax' | 'glassEdge' | 'line'> = {
  inReach: 'wax',
  sealed: 'glassEdge',
  opened: 'line',
};

/** A pin in the colour of the state its capsule is in. The in-reach pin also
 *  gets a halo, so the nearest capsule is findable without reading. */
export function MapPin({
  x, y, state, size = 30,
}: { x: number; y: number; state: CapsuleState; size?: number }) {
  return (
    <View style={{ position: 'absolute', left: x - size / 2, top: y - size }} pointerEvents="none">
      {state === 'inReach' && (
        <View
          style={{
            position: 'absolute', left: size / 2 - 26, top: size - 26,
            width: 52, height: 52, borderRadius: 26,
            borderWidth: 1.5, borderColor: T.wax,
          }}
        />
      )}
      <Icon name="pin" size={size} color={TONE[state]} filled />
    </View>
  );
}
