import React, { useRef, useState } from 'react';
import {
  View, Pressable, TextInput, Modal, useWindowDimensions,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useSharedValue, useAnimatedStyle, runOnJS, withTiming } from 'react-native-reanimated';
import { Type } from '../components/Type';
import { Icon } from '../components/Icon';
import { T, GUT, ROLES } from '../theme';
import { Item, ItemKind, ItemBody, ITEM_SIZE, TRAY, CANVAS_ASPECT } from '../components/CanvasItem';

/** Building a layer by putting things on a canvas.
 *
 *  Items are dragged out of the tray and dropped where you want them, and
 *  anything already on the canvas can be dragged again. Positions are stored
 *  as fractions of the canvas, so a layer looks the same on any screen.
 *
 *  All the dragging runs in worklets, on the UI thread. */
export function Compose({
  photoUri, onDone, onBack,
}: {
  photoUri: string | null;
  onDone: (items: Item[]) => void;
  onBack: () => void;
}) {
  const { width } = useWindowDimensions();
  const canvasW = width - GUT * 2;
  const canvasH = Math.round(canvasW * CANVAS_ASPECT);

  // Measured, because the canvas sits in normal flow now. It used to be
  // placed at a fixed offset with the tray pinned to the bottom, which left a
  // dead band between them on anything but one screen height.
  const [canvasTop, setCanvasTop] = useState(112);

  const [items, setItems] = useState<Item[]>([]);
  const [editing, setEditing] = useState<Item | null>(null);
  const [draft, setDraft] = useState('');
  const nextId = useRef(0);

  const [busy, setBusy] = useState(false);
  const [pickError, setPickError] = useState<string | null>(null);

  const place = (kind: ItemKind, x: number, y: number, uri?: string) => {
    const item: Item = {
      id: `i${nextId.current++}`,
      kind,
      x: Math.min(0.96, Math.max(0, x)),
      y: Math.min(0.94, Math.max(0, y)),
      text: kind === 'text' ? '' : undefined,
      uri,
    };
    setItems((prev) => [...prev, item]);
    if (kind === 'text') { setEditing(item); setDraft(''); }
    return item;
  };

  const addItem = (kind: ItemKind, pageX: number, pageY: number) => {
    const size = ITEM_SIZE[kind];
    const x = (pageX - GUT - size.w / 2) / canvasW;
    const y = (pageY - canvasTop - size.h / 2) / canvasH;
    if (x < -0.15 || x > 1 || y < -0.1 || y > 1) return;   // dropped outside

    // A photo needs a photo. Dropping the chip asks for one, and it lands
    // where the chip was put down. The picker rather than a camera view:
    // a camera inside a modal does not reliably start in a browser, and the
    // picker offers the camera on a phone anyway.
    if (kind === 'photo' && !photoUri) {
      void pickPhoto(Math.min(0.96, Math.max(0, x)), Math.min(0.94, Math.max(0, y)));
      return;
    }
    place(kind, x, y, kind === 'photo' ? photoUri ?? undefined : undefined);
  };

  /** Asking for a photo.
   *
   *  Not async, and nothing is awaited before the picker is launched. On the
   *  web the picker opens the file dialog by dispatching a click at a hidden
   *  input, and a browser only honours that while the user's press is still
   *  the thing being handled. An await ends that window, so the dialog is
   *  refused and nothing happens, with no error anywhere. */
  const pickPhoto = (x: number, y: number) => {
    if (busy) return;
    setPickError(null);
    setBusy(true);

    ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 })
      .then((res) => {
        if (!res.canceled && res.assets[0]?.uri) place('photo', x, y, res.assets[0].uri);
      })
      .catch((e: unknown) => setPickError((e as Error).message ?? 'Could not open your photos'))
      .finally(() => setBusy(false));
  };

  const moveItem = (id: string, x: number, y: number) => {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, x, y } : i)));
  };

  const removeItem = (id: string) => setItems((prev) => prev.filter((i) => i.id !== id));

  return (
    <View style={{ flex: 1, backgroundColor: T.paper }}>
      <View style={{ paddingHorizontal: GUT, paddingTop: 10, paddingBottom: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Pressable onPress={onBack} hitSlop={10}><Icon name="back" size={20} /></Pressable>
          <Type role="display" style={{ marginLeft: 12 }}>Add a layer</Type>
        </View>
        <Type role="meta" color="inkMuted" style={{ marginTop: 4 }}>
          {items.length === 0
            ? 'Drag from the tray onto the paper, or tap to drop it in the middle'
            : 'Drag to move. Long press to remove. Tap text to write'}
        </Type>
      </View>

      {/* the canvas */}
      <View
        onLayout={(e) => setCanvasTop(e.nativeEvent.layout.y)}
        style={{
          marginHorizontal: GUT, width: canvasW, height: canvasH,
          backgroundColor: T.surface, borderWidth: 1, borderColor: T.line,
        }}
      >
        {items.length === 0 && (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <Type role="meta" color="line">Drag anything here</Type>
          </View>
        )}
      </View>

      {/* placed items, above the canvas so they can be dragged past its edge */}
      {items.map((item) => (
        <Placed
          key={item.id}
          item={item}
          photoUri={photoUri}
          canvas={{ left: GUT, top: canvasTop, w: canvasW, h: canvasH }}
          onMove={moveItem}
          onRemove={removeItem}
          onEdit={(i) => { setEditing(i); setDraft(i.text ?? ''); }}
        />
      ))}

      {/* the tray */}
      <View
        style={{
          flexDirection: 'row', paddingHorizontal: GUT, alignItems: 'flex-end',
          marginTop: 18,
        }}
      >
        {TRAY.map((t) => (
          <TrayChip
            key={t.kind}
            kind={t.kind}
            label={t.kind === 'photo' && !photoUri && busy ? 'opening' : t.label}
            // A photo has to be asked for from a real press. Dragging hands
            // off through the gesture thread, and by the time that lands the
            // browser no longer counts it as something the user did, so it
            // refuses to open the file dialog and nothing happens at all.
            tapOnly={t.kind === 'photo' && !photoUri}
            onDrop={addItem}
            onTap={() => {
              if (t.kind === 'photo' && !photoUri) pickPhoto(0.5, 0.42);
              else place(t.kind, 0.42, 0.42, t.kind === 'photo' ? photoUri ?? undefined : undefined);
            }}
            // On the web the chip carries a real file input, so the dialog is
            // opened by the browser's own click on it rather than by anything
            // this code dispatches.
            onFile={(uri) => place('photo', 0.5, 0.42, uri)}
          />
        ))}
      </View>

      <View style={{ marginHorizontal: GUT, marginTop: 16, marginBottom: 20 }}>
        {pickError && (
          <Type role="meta" color="wax" style={{ textAlign: 'center', marginBottom: 8 }}>{pickError}</Type>
        )}
        <Pressable
          onPress={() => onDone(items)}
          disabled={items.length === 0}
          style={{ paddingVertical: 15, alignItems: 'center', backgroundColor: items.length ? T.wax : T.line }}
        >
          <Type role="label" color="surface">Seal this in</Type>
        </Pressable>
        <Type role="meta" color="inkMuted" style={{ textAlign: 'center', marginTop: 6 }}>
          {items.length === 0 ? 'Put something on the paper first' : 'You pinch it into the bottle next'}
        </Type>
      </View>

      {/* writing into a text item */}
      <Modal visible={!!editing} transparent animationType="fade" onRequestClose={() => setEditing(null)}>
        <KeyboardAvoidingView
          style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: '#1C232199' }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={{ backgroundColor: T.surface, padding: GUT }}>
            <Type role="meta" color="inkMuted">WRITE IT IN YOUR HAND</Type>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              autoFocus
              multiline
              placeholder="came back. still can't fit them in"
              placeholderTextColor={T.line}
              style={[ROLES.hand, { color: T.ink, minHeight: 80, marginTop: 8, textAlignVertical: 'top' }]}
            />
            <View style={{ flexDirection: 'row', marginTop: 12 }}>
              <Pressable
                onPress={() => {
                  if (editing) {
                    if (!draft.trim()) removeItem(editing.id);
                    else setItems((p) => p.map((i) => (i.id === editing.id ? { ...i, text: draft } : i)));
                  }
                  setEditing(null);
                }}
                style={{ flex: 1, paddingVertical: 14, alignItems: 'center', backgroundColor: T.wax }}
              >
                <Type role="label" color="surface">Done</Type>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

/** A chip you drag out of the tray. A copy follows your finger, and where you
 *  let go is where the item lands. */
function TrayChip({
  kind, label, onDrop, onTap, onFile, disabled, tapOnly,
}: {
  kind: ItemKind; label: string; disabled?: boolean;
  /** Cannot be dragged, only pressed. See the note at the call site. */
  tapOnly?: boolean;
  onDrop: (k: ItemKind, x: number, y: number) => void;
  onTap: () => void;
  onFile?: (uri: string) => void;
}) {
  // A real <input type="file"> laid over the chip, on the web only.
  //
  // Every indirection between the user's click and the dialog is a way for
  // the browser to refuse it, and asking a library to dispatch a synthetic
  // click is the biggest one. Here the click the user makes lands on the
  // input itself, which is what a file dialog is allowed to open from.
  const webFileInput = Platform.OS === 'web' && tapOnly && onFile
    ? React.createElement('input', {
        type: 'file',
        accept: 'image/*',
        onChange: (e: { target: { files?: FileList | null; value: string } }) => {
          const file = e.target.files?.[0];
          if (file) onFile(URL.createObjectURL(file));
          e.target.value = '';
        },
        style: {
          position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
          opacity: 0, cursor: 'pointer',
        },
      })
    : null;
  const dx = useSharedValue(0);
  const dy = useSharedValue(0);
  const dragging = useSharedValue(0);

  const pan = Gesture.Pan()
    .enabled(!disabled && !tapOnly)
    .onStart(() => { dragging.value = 1; })
    .onUpdate((e) => { dx.value = e.translationX; dy.value = e.translationY; })
    .onEnd((e) => {
      runOnJS(onDrop)(kind, e.absoluteX, e.absoluteY);
      dragging.value = 0;
      dx.value = 0;
      dy.value = 0;
    });

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: dx.value },
      { translateY: dy.value },
      { scale: withTiming(dragging.value ? 1.15 : 1, { duration: 120 }) },
    ],
    zIndex: dragging.value ? 50 : 1,
  }));

  const chip = (
      <AnimatedPressable
        onPress={onTap}
        disabled={disabled}
        style={[
          {
            marginRight: 10, paddingVertical: 10, paddingHorizontal: 12, alignItems: 'center',
            backgroundColor: T.surface, borderWidth: 1, borderColor: T.line,
            opacity: disabled ? 0.4 : 1,
          },
          style,
        ]}
      >
        <Icon
          name={kind === 'photo' ? 'camera' : kind === 'text' ? 'text' : kind === 'sticker' ? 'sticker' : 'plus'}
          size={18}
          color={disabled ? 'line' : 'glassEdge'}
        />
        <Type role="meta" color="inkMuted" style={{ marginTop: 4 }}>{label}</Type>
        {webFileInput}
      </AnimatedPressable>
  );

  // No gesture wrapper at all when the chip is press-only: on the web a
  // GestureDetector sits on the pointer events, and the press is the thing
  // the file dialog depends on.
  return tapOnly ? chip : <GestureDetector gesture={pan}>{chip}</GestureDetector>;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** An item already on the canvas. Drag to move, long press to take it off. */
function Placed({
  item, photoUri, canvas, onMove, onRemove, onEdit,
}: {
  item: Item;
  photoUri: string | null;
  canvas: { left: number; top: number; w: number; h: number };
  onMove: (id: string, x: number, y: number) => void;
  onRemove: (id: string) => void;
  onEdit: (i: Item) => void;
}) {
  const size = ITEM_SIZE[item.kind];
  const baseX = canvas.left + item.x * canvas.w;
  const baseY = canvas.top + item.y * canvas.h;

  const dx = useSharedValue(0);
  const dy = useSharedValue(0);
  const lifted = useSharedValue(0);

  const commit = (tx: number, ty: number) => {
    const x = (baseX + tx - canvas.left) / canvas.w;
    const y = (baseY + ty - canvas.top) / canvas.h;
    onMove(item.id, Math.min(0.96, Math.max(0, x)), Math.min(0.94, Math.max(0, y)));
  };

  const pan = Gesture.Pan()
    .onStart(() => { lifted.value = 1; })
    .onUpdate((e) => { dx.value = e.translationX; dy.value = e.translationY; })
    .onEnd((e) => {
      runOnJS(commit)(e.translationX, e.translationY);
      lifted.value = 0;
      dx.value = 0;
      dy.value = 0;
    });

  const long = Gesture.LongPress().minDuration(500).onStart(() => { runOnJS(onRemove)(item.id); });
  const tap = Gesture.Tap().onEnd(() => { if (item.kind === 'text') runOnJS(onEdit)(item); });

  // Race, not Exclusive. Exclusive gave the long press priority, so the pan
  // could not activate until the long press had failed: dragging an item did
  // nothing for half a second and then jumped. Race lets whichever condition
  // happens first win, which is movement for a drag and time for a hold.

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: dx.value },
      { translateY: dy.value },
      { scale: withTiming(lifted.value ? 1.06 : 1, { duration: 120 }) },
    ],
    zIndex: lifted.value ? 40 : 10,
  }));

  return (
    <GestureDetector gesture={Gesture.Race(pan, long, tap)}>
      <Animated.View
        style={[
          { position: 'absolute', left: baseX, top: baseY, width: size.w, minHeight: size.h },
          style,
        ]}
      >
        <ItemBody item={item} photoUri={photoUri} />
      </Animated.View>
    </GestureDetector>
  );
}
