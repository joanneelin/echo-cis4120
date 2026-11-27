import React from 'react';
import Svg, { Path, Rect, Circle, Ellipse } from 'react-native-svg';
import { T, ColorToken } from '../theme';

// The ten icons, as paths on a 24 x 24 grid. No icon library: keeping them here
// means they inherit the palette and scale cleanly at any size.
export const ICONS = {
  back:    'M15 4 L7 12 L15 20',
  close:   'M5 5 L19 19 M19 5 L5 19',
  pin:     'M12 22 C12 22 20 14.5 20 9 A8 8 0 0 0 4 9 C4 14.5 12 22 12 22 Z',
  nav:     'M12 2 L20 21 L12 16.5 L4 21 Z',
  camera:  'M3 7 h4 l2-3 h6 l2 3 h4 v13 h-18 Z',
  mic:     'M12 3 a3 3 0 0 1 3 3 v6 a3 3 0 0 1 -6 0 v-6 a3 3 0 0 1 3 -3 Z M5 11 a7 7 0 0 0 14 0 M12 18 v3',
  plus:    'M12 4 v16 M4 12 h16',
  text:    'M4 6 h16 M4 12 h16 M4 18 h10',
  sticker: 'M12 3 l2.7 5.6 6.2.7 -4.6 4.2 1.2 6.1 -5.5-3.1 -5.5 3.1 1.2-6.1 -4.6-4.2 6.2-.7z',
  tick:    'M4 12.5 L9.5 18 L20 6',
} as const;

export type IconName = keyof typeof ICONS;
export const ICON_NAMES = Object.keys(ICONS) as IconName[];

export function Icon({
  name,
  size = 24,
  color = 'ink',
  filled,
}: { name: IconName; size?: number; color?: ColorToken; filled?: boolean }) {
  const c = T[color];
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={ICONS[name]} fill={filled ? c : 'none'} stroke={c} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function Padlock({ width, shut, color = 'wax' }: { width: number; shut: boolean; color?: ColorToken }) {
  const c = T[color];
  const height = Math.round((width * 58) / 48);
  return (
    <Svg width={width} height={height} viewBox="0 0 48 58">
      <Path
        d={shut ? 'M14 26 L14 17 A10 10 0 0 1 34 17 L34 26' : 'M14 26 L14 17 A10 10 0 0 1 40 12'}
        fill="none"
        stroke={c}
        strokeWidth={4}
      />
      <Rect x={6} y={26} width={36} height={30} fill="none" stroke={c} strokeWidth={4} />
      <Circle cx={24} cy={38} r={4} fill={c} />
      <Rect x={22.5} y={40} width={3} height={7} fill={c} />
    </Svg>
  );
}

export function Heart({ width, color = 'wax' }: { width: number; color?: ColorToken }) {
  return (
    <Svg width={width} height={width} viewBox="0 0 24 24">
      <Path
        d="M12 21 C3 14.5 2 9.6 5 6.4 C7.6 3.7 11 5 12 7.4 C13 5 16.4 3.7 19 6.4 C22 9.6 21 14.5 12 21 Z"
        fill={T[color]}
      />
    </Svg>
  );
}

export function Doodle({ width, height, color = 'ink' }: { width: number; height: number; color?: ColorToken }) {
  return (
    <Svg width={width} height={height} viewBox="0 0 100 60">
      <Path
        d="M2 40 C12 4 26 58 38 26 C48 0 60 56 72 28 C82 6 92 26 98 46"
        fill="none"
        stroke={T[color]}
        strokeWidth={4}
        strokeLinecap="round"
      />
    </Svg>
  );
}

// The two avatars, also drawn rather than sourced.
export function Dog({ width }: { width: number }) {
  return (
    <Svg width={width} height={width} viewBox="0 0 72 72">
      <Ellipse cx={15} cy={27} rx={10} ry={15} fill={T.line} transform="rotate(-22 15 27)" />
      <Ellipse cx={57} cy={27} rx={10} ry={15} fill={T.line} transform="rotate(22 57 27)" />
      <Ellipse cx={36} cy={41} rx={24} ry={22} fill={T.sand} />
      <Ellipse cx={36} cy={50} rx={13} ry={10} fill={T.paper} />
      <Circle cx={27} cy={37} r={3.4} fill={T.ink} />
      <Circle cx={45} cy={37} r={3.4} fill={T.ink} />
      <Ellipse cx={36} cy={46} rx={4.6} ry={3.6} fill={T.ink} />
      <Path
        d="M36 50 v3.5 M36 53.5 c-3.2 3 -7 .8 -7-1.4 M36 53.5 c3.2 3 7 .8 7-1.4"
        fill="none" stroke={T.ink} strokeWidth={1.8} strokeLinecap="round"
      />
    </Svg>
  );
}

export function Cat({ width }: { width: number }) {
  return (
    <Svg width={width} height={width} viewBox="0 0 72 72">
      <Path d="M13 32 L16 9 L32 22 Z" fill={T.glassEdge} />
      <Path d="M59 32 L56 9 L40 22 Z" fill={T.glassEdge} />
      <Ellipse cx={36} cy={41} rx={23} ry={21} fill={T.glassFog} />
      <Ellipse cx={27} cy={38} rx={3} ry={4.2} fill={T.ink} />
      <Ellipse cx={45} cy={38} rx={3} ry={4.2} fill={T.ink} />
      <Path d="M36 45 l4 3 -4 3 -4-3z" fill={T.ink} />
      <Path d="M36 51 c-3 2.6 -6.5 .8 -6.5-1.2 M36 51 c3 2.6 6.5 .8 6.5-1.2" fill="none" stroke={T.ink} strokeWidth={1.8} strokeLinecap="round" />
      <Path d="M10 40 H20 M10 46 H20 M52 40 H62 M52 46 H62" stroke={T.inkMuted} strokeWidth={1.6} strokeLinecap="round" />
    </Svg>
  );
}
