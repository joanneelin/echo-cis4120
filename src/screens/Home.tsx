import React from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useAppWidth } from '../layout';

/** Short enough that the list and the seal button fit on one phone screen
 *  under the map, with no scrolling on a 390 by 844 phone. */
const MAP_H = 220;
import { Type, s } from '../components/Type';
import { T, GUT, TOP } from '../theme';
import { MapCanvas, MapPin } from '../components/MapCanvas';
import { Icon } from '../components/Icon';
import { Bottle } from '../components/Bottle';
import { Capsule } from '../data/capsules';
import type { OpenCapsule } from '../data/useNearbyOpen';
import { Avatar } from '../components/Avatar';
import { useByDistance } from '../location/useDistance';
import { stageFor } from '../location/gate';
import { formatDistance } from '../location/gate';

/** The map and the capsule list. The nearest capsule is its own card above the
 *  list rather than a row in it, so the one thing worth acting on does not
 *  carry the same weight as the sealed ones. */
export function Home({
  capsules, me, openNearby, onOpen, onCreate, onTakeSlot,
}: {
  capsules: Capsule[];
  /** Who is signed in. The account card used to name a fixed person. */
  me: string;
  /** Capsules sealed here by someone else, with a slot still open. */
  openNearby: OpenCapsule[];
  onOpen: (c: Capsule) => void;
  onCreate: () => void;
  onTakeSlot: (c: OpenCapsule) => void;
}) {
  const width = useAppWidth();
  // Sorted by actual distance, so the card above the list is the capsule that
  // is really closest rather than whichever row came back first.
  const sorted = useByDistance(capsules);
  const nearest = sorted[0];
  const rest = sorted.slice(1);
  const inReach = nearest ? stageFor(nearest.distanceM) !== 'sealed' : false;

  // Nothing sealed yet. Reachable on a fresh account, and the only screen
  // with no content of its own, so it has to say something rather than
  // render an empty page.
  if (!nearest) {
    return (
      <View style={[s.screen, { alignItems: 'center', justifyContent: 'center', padding: GUT * 2 }]}>
        <Bottle width={92} fog={1} cork="in" />
        <Type role="display" style={{ marginTop: 24, textAlign: 'center' }}>
          Nothing sealed yet
        </Type>
        <Type role="body" color="inkMuted" style={{ marginTop: 8, textAlign: 'center' }}>
          A capsule is pinned to a place, and opens when you are standing there
          again. Seal one somewhere worth coming back to.
        </Type>
        <Pressable
          onPress={onCreate}
          style={{ marginTop: 26, paddingVertical: 15, paddingHorizontal: 30, backgroundColor: T.wax }}
        >
          <Type role="label" color="surface">Seal something new</Type>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 30 }}>
      <View style={{ height: MAP_H }}>
        <MapCanvas width={width} height={MAP_H} />
        <MapPin x={width * 0.5} y={MAP_H * 0.5} state={inReach ? 'inReach' : 'sealed'} size={36} />
        <MapPin x={width * 0.77} y={MAP_H * 0.74} state="sealed" />
        <MapPin x={width * 0.26} y={MAP_H * 0.86} state="opened" />

        <View
          style={{
            position: 'absolute', left: GUT, right: GUT, top: TOP,
            flexDirection: 'row', alignItems: 'center',
            backgroundColor: T.surface, borderWidth: 1, borderColor: T.line,
            padding: 12,
          }}
        >
          <Avatar name={me} width={34} />
          <View style={{ marginLeft: 10 }}>
            <Type role="label">{me}</Type>
            <Type role="meta" color="inkMuted">
              {capsules.length} {capsules.length === 1 ? 'capsule' : 'capsules'},{' '}
              {inReach ? '1 in reach' : 'none in reach'}
            </Type>
          </View>
        </View>
      </View>

      {/* Someone else's capsule, open to whoever else was here. It can only
          appear when you are standing at it, which is the same rule it
          opens by. */}
      {openNearby.map((o) => (
        <Pressable
          key={o.id}
          onPress={() => onTakeSlot(o)}
          style={{
            marginHorizontal: GUT, marginTop: 20, padding: 16,
            backgroundColor: T.sand, borderWidth: 1.5, borderColor: T.glassEdge,
          }}
        >
          <Type role="meta" color="glassEdge">SEALED HERE, ONE SLOT OPEN</Type>
          <Type role="head" style={{ marginTop: 4 }}>{o.place}</Type>
          <Type role="meta" color="inkMuted" style={{ marginTop: 2 }}>
            {formatDistance(o.distanceM)} from you · tap to put your card in
          </Type>
        </Pressable>
      ))}

      <Type role="meta" color="inkMuted" style={{ marginHorizontal: GUT, marginTop: 20, marginBottom: 8 }}>
        CLOSEST TO YOU
      </Type>

      <Pressable
        onPress={() => onOpen(nearest)}
        style={{
          marginHorizontal: GUT, padding: 16,
          backgroundColor: T.surface,
          borderWidth: 1, borderColor: inReach ? T.wax : T.line,
        }}
      >
        <Type role="display">{nearest.short}</Type>
        <Type role="meta" color="inkMuted" style={{ marginTop: 2 }}>{nearest.place}</Type>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: 12 }}>
          <Type role="big" color={inReach ? 'wax' : 'inkMuted'}>{formatDistance(nearest.distanceM)}</Type>
          <Type role="meta" color="inkMuted" style={{ marginLeft: 8 }}>
            {inReach ? 'away, in reach' : 'away, still sealed'}
          </Type>
        </View>
        <Type role="tag" color="inkMuted" style={{ marginTop: 8 }}>{nearest.backstop}</Type>
      </Pressable>

      {rest.map((c) => (
        <Pressable
          key={c.id}
          onPress={() => onOpen(c)}
          style={{
            marginHorizontal: GUT, marginTop: 10, padding: 14,
            flexDirection: 'row', alignItems: 'center',
            backgroundColor: T.surface, borderWidth: 1, borderColor: T.line,
            opacity: c.state === 'opened' ? 0.55 : 1,
          }}
        >
          <View style={{ flex: 1 }}>
            <Type role="label">{c.short}</Type>
            <Type role="meta" color="inkMuted">
              {formatDistance(c.distanceM)} away{c.note ? ` · ${c.note}` : ''}
            </Type>
          </View>
          <Icon name="pin" size={18} color={c.state === 'opened' ? 'line' : 'glassEdge'} filled />
        </Pressable>
      ))}

      <Pressable
        onPress={onCreate}
        style={{
          marginHorizontal: GUT, marginTop: 20, paddingVertical: 15,
          backgroundColor: T.wax, alignItems: 'center',
        }}
      >
        <Type role="label" color="surface">Seal something new</Type>
      </Pressable>
    </ScrollView>
  );
}
