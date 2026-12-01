import React, { useState } from 'react';
import { View, ScrollView, Pressable, Image, ActivityIndicator, RefreshControl } from 'react-native';
import { Type, s } from '../components/Type';
import { ItemBody, ITEM_SIZE, CANVAS_ASPECT } from '../components/CanvasItem';
import { Bottle } from '../components/Bottle';
import { Padlock, Heart, Doodle } from '../components/Icon';
import { Avatar } from '../components/Avatar';
import { T, GUT } from '../theme';
import { CONTENTS, SEEDED_CONTENT_FOR } from '../data/capsules';
import type { Card, Layer } from '../data/useCapsule';

/** What was sealed inside, now that the retake has opened it. The private
 *  cards arrive face down and turn over on a tap. Layers added on previous
 *  visits are loaded from the database, so they are still here next time. */
/** "Opened today, N days later", worked out rather than written down. It used
 *  to be a fixed string, so a capsule sealed this morning claimed to have
 *  been waiting since May. */
function openedLine(sealedAt?: string): string {
  const today = new Date();
  const shown = today.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  if (!sealedAt) return `Opened ${shown}`;
  const days = Math.max(0, Math.round((today.getTime() - new Date(sealedAt).getTime()) / 86400000));
  if (days === 0) return `Opened ${shown}, the same day you sealed it`;
  return `Opened ${shown}, ${days} ${days === 1 ? 'day' : 'days'} later`;
}

export function Unlocked({
  capsuleId, cards, layers, loading, me, them, onRefresh, onAddLayer,
}: {
  /** Which capsule this is, so it does not show another one's contents. */
  capsuleId: string;
  cards: Card[];
  layers: Layer[];
  loading: boolean;
  /** Who is signed in on this device, and who the other card belongs to.
   *  These were constants, so signing in as one account still labelled your
   *  own writing with the other one's name. */
  me: string;
  them: string;
  onRefresh: () => void;
  onAddLayer: () => void;
}) {
  const [turned, setTurned] = useState<Record<string, boolean>>({});
  // Item positions are fractions of the canvas, so rendering one back needs
  // the width it is being rendered at.
  const [cardW, setCardW] = useState<Record<string, number>>({});

  return (
    <ScrollView
      style={s.screen}
      contentContainerStyle={{ padding: GUT, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={onRefresh} tintColor={T.glassEdge} />}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Bottle width={44} fog={0} cork="out" />
        <View style={{ marginLeft: 12, flex: 1 }}>
          <Type role="label" color="glassEdge">Unlocked</Type>
          <Type role="meta" color="inkMuted">
            {openedLine(cards.map((c) => c.createdAt).sort()[0])}
          </Type>
        </View>
        <Padlock width={20} shut={false} color="glassEdge" />
      </View>

      {/* Only the capsule these were written for. They used to be drawn on
          every capsule, so one you sealed yourself showed someone else's
          memory in it. */}
      {capsuleId === SEEDED_CONTENT_FOR && (
        <View style={{ marginTop: 20, backgroundColor: T.surface, borderWidth: 1, borderColor: T.line, padding: 18 }}>
          <Type role="display">{CONTENTS.title}</Type>
          {CONTENTS.hand.map((line, i) => (
            <Type key={i} role="hand" style={{ marginTop: 12 }}>{line}</Type>
          ))}
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 16 }}>
            <Doodle width={100} height={50} color="glassEdge" />
            <View style={{ marginLeft: 16 }}><Heart width={26} /></View>
          </View>
        </View>
      )}

      {layers.length > 0 && (
        <>
          <Type role="meta" color="inkMuted" style={{ marginTop: 26, marginBottom: 10 }}>
            LAYERS ADDED SINCE  ({layers.length})
          </Type>
          {layers.map((l) => (
            <View key={l.id} style={{ marginBottom: 10 }}>
              {/* Laid out the way it was composed, so what you arranged is what
                  comes back. Falls back to a plain reading if a layer predates
                  positions. */}
              {/* The photo from the retake sits above whatever was arranged
                  on the canvas. It used to be drawn only when there was
                  nothing else on the layer, so adding anything hid it. */}
              {l.photoUrl && l.items.length > 0 && (
                <Image
                  source={{ uri: l.photoUrl }}
                  style={{ width: '100%', height: 190, backgroundColor: T.sand }}
                  resizeMode="cover"
                />
              )}
              {l.items.length > 0 ? (
                <View
                  onLayout={(e) => setCardW((w) => ({ ...w, [l.id]: e.nativeEvent.layout.width }))}
                  style={{
                    aspectRatio: 1 / CANVAS_ASPECT,
                    backgroundColor: T.surface, borderWidth: 1, borderColor: T.line,
                  }}
                >
                  {l.items.map((it) => (
                    <View
                      key={it.id}
                      style={{
                        position: 'absolute',
                        left: it.x * ((cardW[l.id] ?? 320) - 24) + 12,
                        top: it.y * ((cardW[l.id] ?? 320) * CANVAS_ASPECT - 24) + 12,
                        width: ITEM_SIZE[it.kind].w,
                        minHeight: ITEM_SIZE[it.kind].h,
                      }}
                    >
                      <ItemBody item={it} photoUri={l.photoUrl} />
                    </View>
                  ))}
                </View>
              ) : (
                <View style={{ backgroundColor: T.surface, borderWidth: 1, borderColor: T.line, padding: 14 }}>
                  {l.photoUrl && (
                    <Image source={{ uri: l.photoUrl }} style={{ width: '100%', height: 180, backgroundColor: T.sand }} resizeMode="cover" />
                  )}
                  {l.note && <Type role="hand" style={{ marginTop: l.photoUrl ? 12 : 0 }}>{l.note}</Type>}
                </View>
              )}
              <Type role="meta" color="inkMuted" style={{ marginTop: 6 }}>
                {l.mine ? me : them} · {new Date(l.createdAt).toLocaleDateString()}
              </Type>
            </View>
          ))}
        </>
      )}

      <Type role="meta" color="inkMuted" style={{ marginTop: 26, marginBottom: 10 }}>
        SEALED UNTIL NOW
      </Type>

      {loading && cards.length === 0 && <ActivityIndicator color={T.glassEdge} />}

      {cards.map((card) => {
        const open = turned[card.id];
        const who = card.mine ? me : them;
        return (
          <Pressable
            key={card.id}
            onPress={() => setTurned((t) => ({ ...t, [card.id]: true }))}
            style={{
              marginBottom: 10, padding: 16,
              backgroundColor: open ? T.surface : T.sand,
              borderWidth: 1, borderColor: open ? T.line : T.glassFog,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Avatar name={who} width={26} />
              <Type role="label" style={{ marginLeft: 8 }}>{who}</Type>
              <View style={{ flex: 1 }} />
              <Type role="meta" color="inkMuted">sealed in May</Type>
            </View>
            {open ? (
              <Type role="hand" style={{ marginTop: 10 }}>{card.body}</Type>
            ) : (
              <Type role="meta" color="inkMuted" style={{ marginTop: 10 }}>face down. tap to turn it over</Type>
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
    </ScrollView>
  );
}
