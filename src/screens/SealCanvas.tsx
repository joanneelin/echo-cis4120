import React, { useEffect, useState } from 'react';
import {
  View, useWindowDimensions, Pressable, TextInput, Image,
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue, useAnimatedStyle, useDerivedValue,
  withTiming, withSpring, runOnJS, Easing,
} from 'react-native-reanimated';
import { Type } from '../components/Type';
import { Bottle } from '../components/Bottle';
import { Padlock, Heart, Doodle, Icon } from '../components/Icon';
import { T, GUT, ROLES } from '../theme';
import { COPY } from '../data/capsules';

/** Write a layer, then pinch and drag it into the bottle to seal it.
 *
 *  Two phases on purpose: a canvas you can type into is not a canvas you can
 *  pinch, so composing finishes before the gesture starts.
 *
 *  Both gesture handlers are worklets, so tracking runs on the UI thread and
 *  keeps up even while JavaScript is busy. The commit threshold is two
 *  conditions at once, small enough and close enough, and anything short of it
 *  springs back. */

const COMMIT_SCALE = 0.42;
const COMMIT_RADIUS = 90;
const CANVAS_H = 320;

type Phase = 'compose' | 'aim' | 'sealing' | 'sealed';

export function SealCanvas({
  retakeUri, onDone, addLayer,
}: {
  retakeUri: string | null;
  onDone: () => void;
  addLayer: (i: { note: string; photoUri: string | null }) => Promise<boolean>;
}) {
  const { width, height } = useWindowDimensions();
  const [phase, setPhase] = useState<Phase>('compose');
  const [cork, setCork] = useState<'out' | 'hover' | 'in'>('out');
  const [note, setNote] = useState('');
  const [sticker, setSticker] = useState(false);
  const [doodle, setDoodle] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const canvasW = width - GUT * 2;
  const canvasTop = 60;
  const bottleW = 104;
  const bottleH = Math.round((bottleW * 190) / 120);
  const bottleTop = height - bottleH - 170;
  const targetY = bottleTop + bottleH * 0.5 - (canvasTop + CANVAS_H / 2);

  const scale = useSharedValue(1);
  const saved = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);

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

  // The cork follows the canvas in, then the lock shuts, and the layer is
  // written while that is happening so the wait is hidden by the animation.
  useEffect(() => {
    if (phase !== 'sealing') return;
    let alive = true;
    const a = setTimeout(() => alive && setCork('hover'), 380);
    const b = setTimeout(() => alive && setCork('in'), 760);

    (async () => {
      const ok = await addLayer({ note, photoUri: retakeUri });
      if (!alive) return;
      if (!ok) setSaveError('Could not save that layer. It is still on this screen.');
      setTimeout(() => alive && setPhase('sealed'), 300);
    })();

    return () => { alive = false; clearTimeout(a); clearTimeout(b); };
  }, [phase]);

  const pinch = Gesture.Pinch()
    .enabled(phase === 'aim')
    .onStart(() => { saved.value = scale.value; })
    .onUpdate((e) => { scale.value = Math.min(1, Math.max(0.1, saved.value * e.scale)); })
    .onEnd(() => {
      const d = Math.sqrt(tx.value ** 2 + (ty.value - targetY) ** 2);
      if (scale.value <= COMMIT_SCALE && d <= COMMIT_RADIUS) runOnJS(commit)();
      else runOnJS(cancel)();
    });

  const pan = Gesture.Pan()
    .enabled(phase === 'aim')
    .onStart(() => { startX.value = tx.value; startY.value = ty.value; })
    .onUpdate((e) => { tx.value = startX.value + e.translationX; ty.value = startY.value + e.translationY; })
    .onEnd(() => {
      const d = Math.sqrt(tx.value ** 2 + (ty.value - targetY) ** 2);
      if (scale.value <= COMMIT_SCALE && d <= COMMIT_RADIUS) runOnJS(commit)();
      else if (scale.value > COMMIT_SCALE) runOnJS(cancel)();
    });

  const canvasStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: scale.value }],
    opacity: withTiming(phase === 'sealed' ? 0 : 1, { duration: 200 }),
  }));
  const hintStyle = useAnimatedStyle(() => ({ opacity: 0.4 + 0.6 * progress.value }));

  // ---------------------------------------------------------------- compose
  if (phase === 'compose') {
    return (
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: T.paper }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={{ padding: GUT, paddingBottom: 40 }}>
          <Type role="display">Add a layer</Type>
          <Type role="meta" color="inkMuted" style={{ marginTop: 6, marginBottom: 16 }}>
            Write what the photo does not show
          </Type>

          <View style={{ backgroundColor: T.surface, borderWidth: 1, borderColor: T.line, padding: 16 }}>
            {retakeUri && (
              <Image
                source={{ uri: retakeUri }}
                style={{ width: '100%', height: 170, marginBottom: 14, backgroundColor: T.sand }}
                resizeMode="cover"
              />
            )}

            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="came back. still can't fit them in"
              placeholderTextColor={T.line}
              multiline
              style={[
                ROLES.hand,
                { color: T.ink, minHeight: 90, textAlignVertical: 'top' },
              ]}
            />

            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
              {doodle && <Doodle width={90} height={46} color="glassEdge" />}
              {sticker && <View style={{ marginLeft: 12 }}><Heart width={24} /></View>}
            </View>
          </View>

          <View style={{ flexDirection: 'row', marginTop: 16 }}>
            <Chip label="doodle" on={doodle} onPress={() => setDoodle((v) => !v)} icon="text" />
            <Chip label="sticker" on={sticker} onPress={() => setSticker((v) => !v)} icon="sticker" />
          </View>

          <Pressable
            onPress={() => setPhase('aim')}
            disabled={!note.trim() && !retakeUri}
            style={{
              marginTop: 24, paddingVertical: 15, alignItems: 'center',
              backgroundColor: !note.trim() && !retakeUri ? T.line : T.wax,
            }}
          >
            <Type role="label" color="surface">Seal this in</Type>
          </Pressable>
          <Type role="meta" color="inkMuted" style={{ textAlign: 'center', marginTop: 8 }}>
            {!note.trim() && !retakeUri ? 'Write something first' : 'You pinch it into the bottle next'}
          </Type>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  // ------------------------------------------------------------ aim and seal
  return (
    <View style={{ flex: 1, backgroundColor: T.paper }}>
      <GestureDetector gesture={Gesture.Simultaneous(pinch, pan)}>
        <Animated.View
          style={[
            {
              position: 'absolute', left: GUT, top: canvasTop,
              width: canvasW, height: CANVAS_H,
              backgroundColor: T.surface, borderWidth: 1, borderColor: T.line, padding: 16,
            },
            canvasStyle,
          ]}
        >
          {retakeUri && (
            <Image source={{ uri: retakeUri }} style={{ width: '100%', height: 150, backgroundColor: T.sand }} resizeMode="cover" />
          )}
          <Type role="hand" style={{ marginTop: 12 }} numberOfLines={4}>{note}</Type>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
            {doodle && <Doodle width={80} height={40} color="glassEdge" />}
            {sticker && <View style={{ marginLeft: 12 }}><Heart width={22} /></View>}
          </View>
        </Animated.View>
      </GestureDetector>

      <View style={{ position: 'absolute', left: 0, right: 0, top: bottleTop, alignItems: 'center' }}>
        <Bottle width={bottleW} fog={phase === 'sealed' ? 1 : 0.1} cork={cork} contents={phase !== 'aim'} />
      </View>

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 36, alignItems: 'center', paddingHorizontal: GUT }}>
        {phase === 'sealed' ? (
          <>
            <Padlock width={26} shut />
            <Type role="label" style={{ marginTop: 10, textAlign: 'center' }}>{COPY.sealed}</Type>
            {saveError && <Type role="meta" color="wax" style={{ marginTop: 6, textAlign: 'center' }}>{saveError}</Type>}
            <Pressable onPress={onDone} style={{ marginTop: 18, paddingVertical: 14, paddingHorizontal: 34, backgroundColor: T.wax }}>
              <Type role="label" color="surface">Done</Type>
            </Pressable>
          </>
        ) : phase === 'sealing' ? (
          <>
            <ActivityIndicator color={T.glassEdge} />
            <Type role="label" color="glassEdge" style={{ marginTop: 8 }}>{COPY.lock}</Type>
          </>
        ) : (
          <Animated.View style={hintStyle}>
            <Type role="label" color="inkMuted" style={{ textAlign: 'center' }}>{COPY.sealTarget}</Type>
            <Type role="meta" color="inkMuted" style={{ textAlign: 'center', marginTop: 4 }}>
              Pinch it smaller with two fingers and drag it down
            </Type>
          </Animated.View>
        )}
      </View>
    </View>
  );
}

function Chip({ label, on, onPress, icon }: { label: string; on: boolean; onPress: () => void; icon: 'text' | 'sticker' }) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        flexDirection: 'row', alignItems: 'center', marginRight: 10,
        paddingVertical: 8, paddingHorizontal: 14,
        backgroundColor: on ? T.glassEdge : T.surface,
        borderWidth: 1, borderColor: on ? T.glassEdge : T.line,
      }}
    >
      <Icon name={icon} size={16} color={on ? 'surface' : 'inkMuted'} />
      <Type role="meta" color={on ? 'surface' : 'inkMuted'} style={{ marginLeft: 6 }}>{label}</Type>
    </Pressable>
  );
}
