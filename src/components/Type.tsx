import React from 'react';
import { Text as RNText, TextProps, StyleSheet } from 'react-native';
import { ROLES, Role, T, ColorToken } from '../theme';

// TextProps already has a `role` for accessibility, so it is omitted here:
// in this codebase "role" means one of the nine type roles from the style guide.
type Props = Omit<TextProps, 'role'> & {
  role?: Role;
  color?: ColorToken;
};

/** Every piece of text in the app goes through this, so the nine roles are the
 *  only type sizes that can ever appear. */
export function Type({ role = 'body', color = 'ink', style, ...rest }: Props) {
  return <RNText {...rest} style={[ROLES[role], { color: T[color] }, style]} />;
}

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: T.paper },
  card:   { backgroundColor: T.surface, borderWidth: 1, borderColor: T.line },
  row:    { flexDirection: 'row', alignItems: 'center' },
});
