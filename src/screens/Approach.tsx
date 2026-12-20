import React, { useEffect } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useAppWidth } from '../layout';
import { useSharedValue, withTiming, Easing } from 'react-native-reanimated';
import { Type, s } from '../components/Type';
import { T, GUT, TOP } from '../theme';
import { MapCanvas, MapPin } from '../components/MapCanvas';
import { AnimatedBottle } from '../components/Bottle';
import { StepLadder, Presence, Absence } from '../components/StepLadder';
import { Icon } from '../components/Icon';
import { Capsule, COPY } from '../data/capsules';
import { useDistanceTo } from '../location/useDistance';
import { formatDistance, stepsUnlocked } from '../location/gate';
import { Presence as PresenceState } from '../presence/usePresence';

/** Walking in, arriving, and the glass clearing. One screen rather than
 *  several, because these are the same layout with different conditions met. */
export function Approach({
  capsule, presence, me, them, onBack, onRetake,
}: {
  capsule: Capsule;
  presence: PresenceState;
  /** Who is signed in on this device, and who the other card belongs to.
   *  Both used to be constants, so the screen named fixed people whoever was
   *  actually signed in. */
  me: string;
  them: string;
  onBack: () => void;
  onRetake: () => void;
}) {
  const { distanceM, stage } = useDistanceTo(capsule.coord);
  const width = useAppWidth();

  const atSpot = stage === 'atSpot';
  const { themHere, solo } = presence;

  // Whether you are here is answered locally, by the distance this screen
  // just measured, rather than by waiting for the write to come back. The
  // database still decides what the capsule releases; this only decides what
  // the screen says. They used to disagree for as long as the round trip
  // took, so the title read "You are at home" while the ladder still had you
  // somewhere else.
  const everyoneHere = atSpot && (solo || themHere);
  const done = stepsUnlocked(stage, everyoneHere);

  // The fog is the only thing encoding the unlock state, so it moves only when
  // both people are actually at the spot, and it eases rather than stepping.
  const fog = useSharedValue(1);
  useEffect(() => {
    fog.value = withTiming(everyoneHere ? 0 : 1, { duration: 1600, easing: Easing.inOut(Easing.quad) });
  }, [everyoneHere, fog]);

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 30 }}>
      <View style={{ height: 230 }}>
        <MapCanvas width={width} height={230} />
        <MapPin x={width * 0.5} y={130} state={atSpot ? 'inReach' : 'sealed'} size={36} />
        <Pressable
          onPress={onBack}
          style={{
            position: 'absolute', left: GUT, top: TOP,
            width: 44, height: 44, alignItems: 'center', justifyContent: 'center',
            backgroundColor: T.surface, borderWidth: 1, borderColor: T.line,
          }}
        >
          <Icon name="back" size={20} />
        </Pressable>
      </View>

      <View style={{ backgroundColor: T.surface, borderTopWidth: 1, borderTopColor: T.line, paddingTop: 22 }}>
        <View style={{ flexDirection: 'row', paddingHorizontal: GUT, alignItems: 'flex-start' }}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Type role="display">
              {atSpot ? `You are at ${capsule.short}` : capsule.short}
            </Type>
            {!atSpot && (
              <Type role="meta" color="inkMuted" style={{ marginTop: 6 }}>
                {formatDistance(distanceM)} away
              </Type>
            )}
          </View>
          <AnimatedBottle width={56} fogValue={fog} cork="in" contents />
        </View>

        <View style={{ paddingHorizontal: GUT, marginTop: 22, marginBottom: 18 }}>
          {atSpot
            ? <Presence label={`${me} is here`} />
            : <Absence label={`${me} is ${formatDistance(distanceM)} away`} />}
          {/* Nothing about anyone else on a capsule that is only yours. It
              used to show an absence row saying she had sealed a card in it,
              which was untrue of a capsule sealed alone. */}
          {solo ? (
            <Presence label={capsule.openSlot ? COPY.slotOpen : COPY.slotClosed} />
          ) : themHere ? (
            <Presence label={atSpot ? COPY.themHere(them) : COPY.themWaiting(them)} />
          ) : (
            <Absence label={COPY.alsoSealed(them)} />
          )}
        </View>

        <StepLadder done={done} solo={solo} />

        <View style={{ padding: GUT }}>
          {everyoneHere ? (
            <Pressable
              onPress={onRetake}
              style={{ paddingVertical: 15, backgroundColor: T.wax, alignItems: 'center' }}
            >
              <Type role="label" color="surface">Recreate the moment</Type>
            </Pressable>
          ) : (
            <Type role="meta" color="inkMuted" style={{ textAlign: 'center' }}>
              {stage === 'inReach'
                ? solo
                  ? 'Keep walking. The glass clears when you are standing there'
                  : 'Keep walking. The glass clears when you are both there'
                : 'Too far away. This one opens where it was sealed'}
            </Type>
          )}
        </View>
      </View>
    </ScrollView>
  );
}
