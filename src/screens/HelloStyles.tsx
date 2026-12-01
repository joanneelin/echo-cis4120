import React from 'react';
import { View, ScrollView } from 'react-native';
import { Type, s } from '../components/Type';
import { T, TOKEN_NOTE, ROLES, Role, ColorToken, GUT } from '../theme';
import { Icon, ICON_NAMES, Padlock, Heart, Doodle, Dog, Cat } from '../components/Icon';
import { Bottle } from '../components/Bottle';

/** One example of everything in the style guide: every colour, every type role
 *  at its real size, every icon, and the drawn components in each state. */
export function HelloStyles() {
  const colors = Object.keys(T) as ColorToken[];
  const roles = Object.keys(ROLES) as Role[];

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ padding: GUT, paddingBottom: 80 }}>
      <Type role="display">Echo style guide</Type>
      <Type role="meta" color="inkMuted" style={{ marginTop: 4 }}>
        {colors.length} colours, {roles.length} type roles, {ICON_NAMES.length} icons
      </Type>

      <Section title="Colour" />
      {colors.map((k) => (
        <View key={k} style={[s.row, { marginBottom: 10 }]}>
          <View
            style={{
              width: 56, height: 56, borderRadius: 4,
              backgroundColor: T[k], borderWidth: 1, borderColor: T.line,
            }}
          />
          <View style={{ marginLeft: 12, flex: 1 }}>
            <Type role="label">{k}</Type>
            <Type role="num" color="inkMuted">{T[k]}</Type>
            <Type role="meta" color="inkMuted">{TOKEN_NOTE[k]}</Type>
          </View>
        </View>
      ))}

      <Section title="Type" />
      {roles.map((r) => (
        <View key={r} style={{ marginBottom: 14 }}>
          <Type role="meta" color="inkMuted">
            {r}  {ROLES[r].fontFamily}  {ROLES[r].fontSize}/{ROLES[r].lineHeight}
          </Type>
          <Type role={r}>The ones we couldn't fit in frame</Type>
        </View>
      ))}

      <Section title="Icons" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {ICON_NAMES.map((n) => (
          <View key={n} style={{ width: 66, alignItems: 'center', marginBottom: 14 }}>
            <Icon name={n} size={26} />
            <Type role="meta" color="inkMuted" style={{ marginTop: 4 }}>{n}</Type>
          </View>
        ))}
      </View>

      <Section title="Drawn components" />
      <View style={[s.row, { justifyContent: 'space-between', marginBottom: 8 }]}>
        {([
          ['sealed', 1, 'in'],
          ['clearing', 0.45, 'in'],
          ['clear', 0, 'hover'],
          ['open', 0, 'out'],
        ] as const).map(([label, fog, cork]) => (
          <View key={label} style={{ alignItems: 'center' }}>
            <Bottle width={62} fog={fog} cork={cork} contents={fog < 0.9} />
            <Type role="meta" color="inkMuted">{label}</Type>
          </View>
        ))}
      </View>

      <View style={[s.row, { marginTop: 16 }]}>
        {[
          ['lock shut', <Padlock key="a" width={30} shut />],
          ['lock open', <Padlock key="b" width={30} shut={false} />],
          ['sticker', <Heart key="c" width={28} />],
          ['doodle', <Doodle key="d" width={48} height={30} />],
          ['avatar, dog', <Dog key="e" width={38} />],
          ['avatar, cat', <Cat key="f" width={38} />],
        ].map(([label, node], i) => (
          <View key={i} style={{ alignItems: 'center', marginRight: 16 }}>
            {node as React.ReactNode}
            <Type role="meta" color="inkMuted" style={{ marginTop: 4 }}>{label as string}</Type>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

function Section({ title }: { title: string }) {
  return (
    <View style={{ marginTop: 28, marginBottom: 12, borderTopWidth: 1, borderTopColor: T.line, paddingTop: 12 }}>
      <Type role="head">{title}</Type>
    </View>
  );
}
