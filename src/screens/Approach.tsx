import React, { useEffect } from 'react';
import { View, ScrollView, Pressable, useWindowDimensions } from 'react-native';
import { useSharedValue, withTiming, Easing } from 'react-native-reanimated';
import { Type, s } from '../components/Type';
import { T, GUT, TOP } from '../theme';
import { MapCanvas, MapPin } from '../components/MapCanvas';
import { AnimatedBottle } from '../components/Bottle';
import { StepLadder, Presence, Absence } from '../components/StepLadder';
import { Icon } from '../components/Icon';
import { Capsule, YOU, THEM, COPY } from '../data/capsules';
import { usePosition } from '../location/PositionProvider';
import { formatDistance, stepsUnlocked } from '../location/gate';
import { Presence as PresenceState } from '../presence/usePresence';

/** Frames 02 to 07. One screen, because the states are the same screen with
 *  different conditions met, and a Figma prototype needed separate frames only
 *  because it cannot hold state. */
export function Approach({
  capsule, presence, onBack, onRetake,
}: {
  capsule: Capsule;
  presence: PresenceState;
  onBack: () => void;
  onRetake: () => void;
}) {
  const { distanceM, stage } = usePosition();
  const { width } = useWindowDimensions();
  const { themHere, told, tellThem } = presence;

  const atSpot = stage === 'atSpot';
  const bothHere = atSpot && themHere;
  const done = stepsUnlocked(stage, themHere);

  // The fog is the only thing encoding the unlock state, so it moves only when
  // both people are actually at the spot, and it moves smoothly rather than in
  // steps. Requirement 6.
  const fog = useSharedValue(1);
  useEffect(() => {
    fog.value = withTiming(bothHere ? 0 : 1, { duration: 1600, easing: Easing.inOut(Easing.quad) });
  }, [bothHere, fog]);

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
          {atSpot ? <Presence label={`${YOU} is here`} /> : <Absence label={`${YOU} is ${formatDistance(distanceM)} away`} />}
          {themHere
            ? <Presence label={`${THEM} is here`} />
            : <Absence label={told ? COPY.onWay : COPY.notHereYet} />}
        </View>

        <StepLadder done={done} />

        <View style={{ padding: GUT }}>
          {bothHere ? (
            <Pressable
              onPress={onRetake}
              style={{ paddingVertical: 15, backgroundColor: T.wax, alignItems: 'center' }}
            >
              <Type role="label" color="surface">Recreate the moment</Type>
            </Pressable>
          ) : atSpot && !told ? (
            <Pressable
              onPress={tellThem}
              style={{
                paddingVertical: 15, alignItems: 'center',
                backgroundColor: T.surface, borderWidth: 1.5, borderColor: T.glassEdge,
              }}
            >
              <Type role="label" color="glassEdge">{COPY.tellThem}</Type>
            </Pressable>
          ) : (
            <Type role="meta" color="inkMuted" style={{ textAlign: 'center' }}>
              {atSpot ? COPY.told : 'Keep walking. The glass clears when you are both here'}
            </Type>
          )}
        </View>
      </View>
    </ScrollView>
  );
}
