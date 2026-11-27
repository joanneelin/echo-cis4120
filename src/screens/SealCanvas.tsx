import React, { useEffect, useState } from 'react';
import { View, useWindowDimensions, Pressable } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue, useAnimatedStyle, useDerivedValue,
  withTiming, withSpring, runOnJS, Easing,
} from 'react-native-reanimated';
import { Type } from '../components/Type';
import { Bottle } from '../components/Bottle';
import { Padlock, Heart, Doodle } from '../components/Icon';
import { T, GUT } from '../theme';
import { CONTENTS, COPY } from '../data/capsules';

/** Requirement 6. The sealing gesture is the main reason Echo is not a form,
 *  and the check-in feedback said the interaction was reading as one, so this
 *  is the screen that answer lives on.
 *
 *  Both handlers are worklets, so the tracking runs on the UI thread and keeps
 *  up even while JavaScript is busy. That is what "60 fps with no stutter"
 *  means here: it is a property of where the code runs, not of how fast it is. */

const COMMIT_SCALE = 0.42;   // small enough to fit through the neck
const COMMIT_RADIUS = 90;    // and close enough to the bottle to count
const CANVAS_H = 300;

type Phase = 'idle' | 'sealing' | 'sealed';

export function SealCanvas({ onDone }: { onDone: () => void }) {
  const { width, height } = useWindowDimensions();
  const [phase, setPhase] = useState<Phase>('idle');
  const [cork, setCork] = useState<'out' | 'hover' | 'in'>('out');

  const canvasW = width - GUT * 2;
  const canvasTop = 70;
  const bottleW = 110;
  const bottleH = Math.round((bottleW * 190) / 120);
  const bottleTop = height - bottleH - 150;

  // Where the canvas has to end up, as an offset from where it starts.
  const targetY = bottleTop + bottleH * 0.5 - (canvasTop + CANVAS_H / 2);

  const scale = useSharedValue(1);
  const saved = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);

  /** 0 when the canvas is untouched, 1 when it would commit. Drives the label
   *  so the threshold is visible rather than something you discover by failing. */
  const progress = useDerivedValue(() => {
    const shrink = Math.min(1, Math.max(0, (1 - scale.value) / (1 - COMMIT_SCALE)));
    const dist = Math.sqrt(tx.value ** 2 + (ty.value - targetY) ** 2);
    const near = Math.min(1, Math.max(0, 1 - dist / (COMMIT_RADIUS * 3)));
    return Math.min(shrink, near);
  });

  const commit = () => {
    setPhase('sealing');
    scale.value = withTiming(0.02, { duration: 420, easing: Easing.in(Easing.quad) });
    tx.value = withTiming(0, { duration: 420 });
    ty.value = withTiming(targetY, { duration: 420 });
  };

  const cancel = () => {
    scale.value = withSpring(1, { damping: 18 });
    tx.value = withSpring(0, { damping: 18 });
    ty.value = withSpring(0, { damping: 18 });
  };

  // The cork follows the canvas in, then the lock shuts. Separate from the
  // gesture so the seal reads as a consequence rather than a cut.
  useEffect(() => {
    if (phase !== 'sealing') return;
    const a = setTimeout(() => setCork('hover'), 380);
    const b = setTimeout(() => setCork('in'), 760);
    const c = setTimeout(() => setPhase('sealed'), 1150);
    return () => { clearTimeout(a); clearTimeout(b); clearTimeout(c); };
  }, [phase]);

  const pinch = Gesture.Pinch()
    .onStart(() => { saved.value = scale.value; })
    .onUpdate((e) => { scale.value = Math.min(1, Math.max(0.1, saved.value * e.scale)); })
    .onEnd(() => {
      const dist = Math.sqrt(tx.value ** 2 + (ty.value - targetY) ** 2);
      if (scale.value <= COMMIT_SCALE && dist <= COMMIT_RADIUS) runOnJS(commit)();
      else runOnJS(cancel)();
    });

  const pan = Gesture.Pan()
    .onStart(() => { startX.value = tx.value; startY.value = ty.value; })
    .onUpdate((e) => {
      tx.value = startX.value + e.translationX;
      ty.value = startY.value + e.translationY;
    })
    .onEnd(() => {
      const dist = Math.sqrt(tx.value ** 2 + (ty.value - targetY) ** 2);
      if (scale.value <= COMMIT_SCALE && dist <= COMMIT_RADIUS) runOnJS(commit)();
      else if (scale.value > COMMIT_SCALE) runOnJS(cancel)();
    });

  const canvasStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: scale.value }],
    opacity: withTiming(phase === 'sealed' ? 0 : 1, { duration: 200 }),
  }));

  const hintStyle = useAnimatedStyle(() => ({ opacity: 0.4 + 0.6 * progress.value }));

  return (
    <View style={{ flex: 1, backgroundColor: T.paper }}>
      <GestureDetector gesture={Gesture.Simultaneous(pinch, pan)}>
        <Animated.View
          style={[
            {
              position: 'absolute', left: GUT, top: canvasTop,
              width: canvasW, height: CANVAS_H,
              backgroundColor: T.surface, borderWidth: 1, borderColor: T.line,
              padding: 18,
            },
            canvasStyle,
          ]}
        >
          <Type role="display">{CONTENTS.title}</Type>
          <Type role="hand" color="inkMuted" style={{ marginTop: 14 }}>{CONTENTS.newLayer}</Type>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 18 }}>
            <Doodle width={90} height={46} color="glassEdge" />
            <View style={{ marginLeft: 14 }}><Heart width={24} /></View>
          </View>
          <Type role="tag" color="inkMuted" style={{ position: 'absolute', left: 18, bottom: 14 }}>
            11 Nov 2026
          </Type>
        </Animated.View>
      </GestureDetector>

      <View style={{ position: 'absolute', left: 0, right: 0, top: bottleTop, alignItems: 'center' }}>
        <Bottle width={bottleW} fog={phase === 'sealed' ? 1 : 0.1} cork={cork} contents={phase !== 'idle'} />
      </View>

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 40, alignItems: 'center', paddingHorizontal: GUT }}>
        {phase === 'sealed' ? (
          <>
            <Padlock width={26} shut />
            <Type role="label" style={{ marginTop: 10, textAlign: 'center' }}>{COPY.sealed}</Type>
            <Pressable
              onPress={onDone}
              style={{ marginTop: 18, paddingVertical: 14, paddingHorizontal: 34, backgroundColor: T.wax }}
            >
              <Type role="label" color="surface">Done</Type>
            </Pressable>
          </>
        ) : phase === 'sealing' ? (
          <Type role="label" color="glassEdge">{COPY.lock}</Type>
        ) : (
          <Animated.View style={hintStyle}>
            <Type role="label" color="inkMuted" style={{ textAlign: 'center' }}>
              {COPY.sealTarget}
            </Type>
            <Type role="meta" color="inkMuted" style={{ textAlign: 'center', marginTop: 4 }}>
              Pinch it smaller with two fingers and drag it down
            </Type>
          </Animated.View>
        )}
      </View>
    </View>
  );
}
