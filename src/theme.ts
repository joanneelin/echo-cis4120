// Design tokens. Ten colours and nine type roles. Everything visual in the app
// resolves to something in this file, so changing a value here changes it
// everywhere. The style guide screen renders all of them.

export const T = {
  ink:       '#1C2321',
  inkMuted:  '#5B6660',
  paper:     '#F7F4EF',
  surface:   '#FFFFFF',
  line:      '#D0C7B9',
  sand:      '#E8E0D4',
  glassFog:  '#B9C9C2',
  glassEdge: '#2F6F5B',
  wax:       '#9E3B33',
  waxPress:  '#7E2E27',
} as const;

export type ColorToken = keyof typeof T;

export const TOKEN_NOTE: Record<ColorToken, string> = {
  ink:       'All primary text and icons',
  inkMuted:  'Secondary text, distances, timestamps',
  paper:     'App background',
  surface:   'Cards and the canvas itself',
  line:      'Hairlines, dividers, inactive tray slots',
  sand:      'Map landmass, cork, empty states',
  glassFog:  'The locked bottle, opaque. Steps 1 and 2',
  glassEdge: 'Bottle stroke, cleared glass, step numbers',
  wax:       'The seal action and the padlock',
  waxPress:  'Pressed state on wax',
};

// Type roles: font family, size, line height, letter spacing.
// The family strings are the names the @expo-google-fonts packages register.
export const ROLES = {
  display: { fontFamily: 'Fraunces_600SemiBold', fontSize: 26, lineHeight: 30, letterSpacing: 0 },
  head:    { fontFamily: 'Inter_600SemiBold',    fontSize: 17, lineHeight: 22, letterSpacing: 0 },
  body:    { fontFamily: 'Inter_400Regular',     fontSize: 15, lineHeight: 21, letterSpacing: 0 },
  label:   { fontFamily: 'Inter_600SemiBold',    fontSize: 15, lineHeight: 20, letterSpacing: 0.2 },
  meta:    { fontFamily: 'Inter_500Medium',      fontSize: 13, lineHeight: 16, letterSpacing: 0.4 },
  num:     { fontFamily: 'Inter_700Bold',        fontSize: 13, lineHeight: 13, letterSpacing: 0 },
  hand:    { fontFamily: 'Caveat_500Medium',     fontSize: 22, lineHeight: 26, letterSpacing: 0 },
  tag:     { fontFamily: 'Caveat_500Medium',     fontSize: 17, lineHeight: 20, letterSpacing: 0 },
  big:     { fontFamily: 'Inter_600SemiBold',    fontSize: 40, lineHeight: 44, letterSpacing: -0.5 },
} as const;

export type Role = keyof typeof ROLES;

// Layout. No status bar by house style.
export const GUT = 20;
export const TOP = 28;
