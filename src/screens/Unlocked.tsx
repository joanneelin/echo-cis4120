import React, { useState } from 'react';
import { View, ScrollView, Pressable, Image } from 'react-native';
import { Type, s } from '../components/Type';
import { Bottle } from '../components/Bottle';
import { Padlock, Heart, Doodle, Dog, Cat } from '../components/Icon';
import { T, GUT } from '../theme';
import { CONTENTS, YOU, THEM } from '../data/capsules';

/** Frames 11 to 13. What was sealed inside, now that the retake has opened it.
 *  The two private cards arrive face down and turn over on a tap, because the
 *  point of the mechanic is that each person wrote something the other had not
 *  read until this moment. */
export function Unlocked({ retakeUri, onAddLayer }: { retakeUri: string | null; onAddLayer: () => void }) {
  const [turned, setTurned] = useState<Record<number, boolean>>({});

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ padding: GUT, paddingBottom: 40 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Bottle width={44} fog={0} cork="out" />
        <View style={{ marginLeft: 12, flex: 1 }}>
          <Type role="label" color="glassEdge">Unlocked</Type>
          <Type role="meta" color="inkMuted">{CONTENTS.openedOn}</Type>
        </View>
        <Padlock width={20} shut={false} color="glassEdge" />
      </View>

      <View style={{ marginTop: 20, backgroundColor: T.surface, borderWidth: 1, borderColor: T.line, padding: 18 }}>
        <Type role="display">{CONTENTS.title}</Type>

        {retakeUri && (
          <Image
            source={{ uri: retakeUri }}
            style={{ width: '100%', height: 200, marginTop: 14, backgroundColor: T.sand }}
            resizeMode="cover"
          />
        )}
        {retakeUri && (
          <Type role="meta" color="inkMuted" style={{ marginTop: 6 }}>
            the layer you just added
          </Type>
        )}

        {CONTENTS.hand.map((line, i) => (
          <Type key={i} role="hand" color="ink" style={{ marginTop: 12 }}>{line}</Type>
        ))}

        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 16 }}>
          <Doodle width={100} height={50} color="glassEdge" />
          <View style={{ marginLeft: 16 }}><Heart width={26} /></View>
        </View>
      </View>

      <Type role="meta" color="inkMuted" style={{ marginTop: 26, marginBottom: 10 }}>
        SEALED UNTIL NOW
      </Type>

      {CONTENTS.private.map((card, i) => {
        const open = turned[i];
        return (
          <Pressable
            key={i}
            onPress={() => setTurned((t) => ({ ...t, [i]: true }))}
            style={{
              marginBottom: 10, padding: 16,
              backgroundColor: open ? T.surface : T.sand,
              borderWidth: 1, borderColor: open ? T.line : T.glassFog,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              {card.from === YOU ? <Dog width={26} /> : <Cat width={26} />}
              <Type role="label" style={{ marginLeft: 8 }}>{card.from}</Type>
              <View style={{ flex: 1 }} />
              <Type role="meta" color="inkMuted">{card.sealed}</Type>
            </View>
            {open ? (
              <Type role="hand" style={{ marginTop: 10 }}>{card.text}</Type>
            ) : (
              <Type role="meta" color="inkMuted" style={{ marginTop: 10 }}>
                face down. tap to turn it over
              </Type>
            )}
          </Pressable>
        );
      })}

      <Pressable
        onPress={onAddLayer}
        style={{ marginTop: 18, paddingVertical: 15, backgroundColor: T.wax, alignItems: 'center' }}
      >
        <Type role="label" color="surface">Add a new layer, and reseal it</Type>
      </Pressable>
      <Type role="meta" color="inkMuted" style={{ textAlign: 'center', marginTop: 8 }}>
        It goes back to {THEM} and the place, sealed again
      </Type>
    </ScrollView>
  );
}
