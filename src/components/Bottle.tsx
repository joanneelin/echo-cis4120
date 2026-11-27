import React from 'react';
import Svg, { Path, Rect, G } from 'react-native-svg';
import Animated, { useAnimatedProps, SharedValue } from 'react-native-reanimated';
import { T } from '../theme';

// The bottle outline. viewBox is 120 x 190, so every coordinate below is in
// that space and the component scales by width alone.
const BOTTLE_D =
  'M48 32 L48 70 C48 84 18 94 18 114 L18 162 C18 172 30 176 60 176 ' +
  'C90 176 102 172 102 162 L102 114 C102 94 72 84 72 70 L72 32 Z';

export type Cork = 'in' | 'hover' | 'out' | 'none';

const AnimatedPath = Animated.createAnimatedComponent(Path);

function Cork({ state }: { state: Cork }) {
  if (state === 'none') return null;
  const plug = (
    <>
      <Rect x={44} y={12} width={32} height={24} fill={T.sand} stroke={T.ink} strokeWidth={2.4} />
      <Rect x={41} y={23} width={38} height={9} fill={T.wax} />
    </>
  );
  if (state === 'hover') return <G transform="translate(0,-26)">{plug}</G>;
  if (state === 'out') return <G transform="translate(14,-44) rotate(22 60 24)">{plug}</G>;
  return <>{plug}</>;
}

/** The contents sit behind the glass, so the fog really does hide them rather
 *  than being drawn on top of them. */
function Contents() {
  return (
    <>
      <Rect x={32} y={138} width={56} height={22} rx={11} fill="none" stroke={T.ink} strokeWidth={2.4} />
      <Path d="M42 145 H76 M42 152 H66" stroke={T.inkMuted} strokeWidth={2} />
      <Path
        d="M60 108 l4.6 9.6 10.5 1.1 -7.8 7.1 2.1 10.3 -9.4-5.3 -9.4 5.3 2.1-10.3 -7.8-7.1 10.5-1.1z"
        fill={T.ink}
      />
      <Rect x={30} y={118} width={16} height={14} fill="none" stroke={T.inkMuted} strokeWidth={2} />
    </>
  );
}

type Common = { width: number; cork?: Cork; contents?: boolean };

/** Static bottle. `fog` 1 is fully sealed, 0 is clear glass. */
export function Bottle({ width, fog = 1, cork = 'in', contents }: Common & { fog?: number }) {
  const height = Math.round((width * 190) / 120);
  return (
    <Svg width={width} height={height} viewBox="0 0 120 190">
      {fog > 0.02 && <Path d={BOTTLE_D} fill={T.glassFog} fillOpacity={fog} />}
      <Path d={BOTTLE_D} fill={T.glassEdge} fillOpacity={0.13 * (1 - fog)} />
      {contents && <Contents />}
      <Path d={BOTTLE_D} fill="none" stroke={T.glassEdge} strokeWidth={fog > 0.5 ? 3 : 3.6} strokeLinejoin="round" />
      <Cork state={cork} />
    </Svg>
  );
}

/** The same bottle with the fog driven by a Reanimated value, so it eases from
 *  opaque to clear on the UI thread rather than stepping between states. */
export function AnimatedBottle({
  width,
  fogValue,
  cork = 'in',
  contents,
}: Common & { fogValue: SharedValue<number> }) {
  const height = Math.round((width * 190) / 120);
  const fogProps = useAnimatedProps(() => ({ fillOpacity: fogValue.value }));
  const tintProps = useAnimatedProps(() => ({ fillOpacity: 0.13 * (1 - fogValue.value) }));

  return (
    <Svg width={width} height={height} viewBox="0 0 120 190">
      <AnimatedPath d={BOTTLE_D} fill={T.glassFog} animatedProps={fogProps} />
      <AnimatedPath d={BOTTLE_D} fill={T.glassEdge} animatedProps={tintProps} />
      {contents && <Contents />}
      <Path d={BOTTLE_D} fill="none" stroke={T.glassEdge} strokeWidth={3.2} strokeLinejoin="round" />
      <Cork state={cork} />
    </Svg>
  );
}
