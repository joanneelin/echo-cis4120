import React, { useEffect, useState } from 'react';
import { View, Pressable, ActivityIndicator } from 'react-native';
import { useAppWidth, useFrame } from '../layout';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue, useAnimatedStyle, useDerivedValue,
  withTiming, withSpring, runOnJS, Easing,
} from 'react-native-reanimated';
import { Type } from '../components/Type';
import { Bottle } from '../components/Bottle';
import { Padlock } from '../components/Icon';
import { T, GUT } from '../theme';
import { COPY } from '../data/capsules';
import { Item, ItemBody, ITEM_SIZE, CANVAS_ASPECT } from '../components/CanvasItem';

/** Write a layer, then pinch and drag it into the bottle to seal it.
 *
 *  Two phases on purpose: a canvas you can type into is not a canvas you can
 *  pinch, so composing finishes before the gesture starts.
 *
 *  Both gesture handlers are worklets, so tracking runs on the UI thread and
 *  keeps up even while JavaScript is busy. The commit threshold is two
 *  conditions at once, small enough and close enough, and anything short of it
 *  springs back. */

/** How close the canvas has to get to the bottle before it goes in. */
const COMMIT_RADIUS = 110;
/** Where it starts shrinking. Between here and COMMIT_RADIUS it scales down
 *  on its own, so dragging is enough on its own and a pinch is an
 *  accelerator rather than a requirement. Requiring two fingers made this
 *  impossible with a mouse and undiscoverable with one. */
const SHRINK_FROM = 420;
const MIN_AUTO_SCALE = 0.3;


type Phase = 'aim' | 'sealing' | 'sealed';

export function SealCanvas({
  items, retakeUri, solo, onDone, addLayer,
}: {
  items: Item[];
  retakeUri: string | null;
  /** Nobody else is on this capsule, so it cannot say "you both". */
  solo?: boolean;
  onDone: () => void;
  addLayer: (i: { items: Item[]; photoUri: string | null }) => Promise<boolean>;
}) {
  const sealedLine = solo ? COPY.sealedSolo : COPY.sealed;
  const width = useAppWidth();
  const k = useFrame().scale;
  const [phase, setPhase] = useState<Phase>('aim');
  const [cork, setCork] = useState<'out' | 'hover' | 'in'>('out');
  const [saveError, setSaveError] = useState<string | null>(null);

  const canvasW = width - GUT * 2;
  const CANVAS_H = Math.round(canvasW * CANVAS_ASPECT);
  const canvasTop = 60;
  const bottleW = 104;

  // Measured rather than computed. The bottle and the hint used to be placed
  // with magic offsets from the window height, which overlapped as soon as
  // the window was short.
  const [bottleY, setBottleY] = useState(420);
  const targetY = bottleY - (canvasTop + CANVAS_H / 2);

  const pinch = useSharedValue(1);     // what two fingers asked for
  const savedPinch = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);

  /** Distance from where the canvas is now to where the bottle is. */
  const distance = useDerivedValue(() =>
    Math.sqrt(tx.value ** 2 + (ty.value - targetY) ** 2));

  /** 0 when the canvas has not moved, 1 when it is close enough to go in. */
  const progress = useDerivedValue(() => {
    const d = distance.value;
    if (d <= COMMIT_RADIUS) return 1;
    if (d >= SHRINK_FROM) return 0;
    return (SHRINK_FROM - d) / (SHRINK_FROM - COMMIT_RADIUS);
  });

  /** The canvas shrinks as it approaches, so it visibly becomes something
   *  that could fit through the neck. Pinching multiplies it. */
  const scale = useDerivedValue(() => {
    const auto = 1 - progress.value * (1 - MIN_AUTO_SCALE);
    return Math.max(0.08, Math.min(1, auto * pinch.value));
  });

  // sealed is a plain number so the shrink animation can be driven after the
  // gesture ends, when scale is derived and cannot be assigned to.
  const sealing = useSharedValue(0);

  const commit = () => {
    setPhase('sealing');
    sealing.value = withTiming(1, { duration: 420, easing: Easing.in(Easing.quad) });
    tx.value = withTiming(0, { duration: 420 });
    ty.value = withTiming(targetY, { duration: 420 });
  };

  const cancel = () => {
    pinch.value = withSpring(1, { damping: 18 });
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
      const ok = await addLayer({ items, photoUri: retakeUri });
      if (!alive) return;
      if (!ok) setSaveError('Could not save that layer. It is still on this screen.');
      setTimeout(() => alive && setPhase('sealed'), 300);
    })();

    return () => { alive = false; clearTimeout(a); clearTimeout(b); };
  }, [phase]);

  // One condition now, and it is about where the canvas is rather than how
  // small it is, because the size follows the position. Letting go close
  // enough seals it; letting go anywhere else springs it back.
  const pinchGesture = Gesture.Pinch()
    .enabled(phase === 'aim')
    .onStart(() => { savedPinch.value = pinch.value; })
    .onUpdate((e) => { pinch.value = Math.max(0.25, Math.min(1.4, savedPinch.value * e.scale)); })
    .onEnd(() => {
      if (distance.value <= COMMIT_RADIUS) runOnJS(commit)();
    });

  const pan = Gesture.Pan()
    .enabled(phase === 'aim')
    .onStart(() => { startX.value = tx.value; startY.value = ty.value; })
    .onUpdate((e) => { tx.value = startX.value + e.translationX / k; ty.value = startY.value + e.translationY / k; })
    .onEnd(() => {
      if (distance.value <= COMMIT_RADIUS) runOnJS(commit)();
      else runOnJS(cancel)();
    });

  const canvasStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: tx.value },
      { translateY: ty.value },
      { scale: scale.value * (1 - sealing.value * 0.97) },
    ],
    opacity: withTiming(phase === 'sealed' ? 0 : 1, { duration: 200 }),
  }));
  const hintStyle = useAnimatedStyle(() => ({ opacity: 0.45 + 0.55 * progress.value }));

  /** The bottle brightens as the canvas gets close, so the target is obvious
   *  without a label telling you where to aim. */
  const targetStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + progress.value * 0.08 }],
    opacity: 0.75 + progress.value * 0.25,
  }));

  // ------------------------------------------------------------ aim and seal
  return (
    <View style={{ flex: 1, backgroundColor: T.paper }}>
      <GestureDetector gesture={Gesture.Simultaneous(pinchGesture, pan)}>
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
          {items.map((it) => (
            <View
              key={it.id}
              style={{
                position: 'absolute',
                left: it.x * (canvasW - 24) + 12,
                top: it.y * (CANVAS_H - 24) + 12,
                width: ITEM_SIZE[it.kind].w,
                minHeight: ITEM_SIZE[it.kind].h,
              }}
            >
              <ItemBody item={it} photoUri={retakeUri} />
            </View>
          ))}
        </Animated.View>
      </GestureDetector>

      {/* The bottle and whatever is being said about it sit in normal flow at
          the bottom, so they cannot land on top of each other. */}
      <View style={{ flex: 1, justifyContent: 'flex-end', paddingBottom: 28 }} pointerEvents="box-none">
        <Animated.View
          style={[{ alignItems: 'center' }, targetStyle]}
          onLayout={(e) => {
            const { y, height: h } = e.nativeEvent.layout;
            setBottleY(y + h / 2);
          }}
        >
          <Bottle width={bottleW} fog={phase === 'sealed' ? 1 : 0.1} cork={cork} contents={phase !== 'aim'} />
        </Animated.View>

        <View style={{ alignItems: 'center', paddingHorizontal: GUT, marginTop: 22, minHeight: 112 }}>
          {phase === 'sealed' ? (
            <>
              <Padlock width={26} shut />
              <Type role="label" style={{ marginTop: 10, textAlign: 'center' }}>{sealedLine}</Type>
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
                Drag it down onto the bottle. It shrinks as it gets close
              </Type>
            </Animated.View>
          )}
        </View>
      </View>
    </View>
  );
}
