import React, { useState } from 'react';
import {
  View, ScrollView, Pressable, TextInput, Image, ActivityIndicator,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { useAppWidth } from '../layout';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Type, s } from '../components/Type';
import { Icon, Padlock } from '../components/Icon';
import { Avatar } from '../components/Avatar';
import { Bottle } from '../components/Bottle';
import { MapCanvas, MapPin } from '../components/MapCanvas';
import { T, GUT, TOP, ROLES } from '../theme';
import { usePosition } from '../location/PositionProvider';
import type { Person } from '../data/usePeople';

/** Sealing a new capsule where you are standing.
 *
 *  Four steps: confirm the place, take the photo it opens with, write the card
 *  that stays sealed, and seal it. The place is read from where you are rather
 *  than typed, because the coordinates are the lock. */
type Step = 'place' | 'photo' | 'card' | 'sealing' | 'done';

export function CreateCapsule({
  onCancel, onCreated, me, people,
}: {
  /** Who is signed in, so the card you are about to seal is yours. */
  me: string;
  /** Who a slot could be left for. */
  people: Person[];
  onCancel: () => void;
  onCreated: (input: {
    place: string; note: string; photoUri: string | null; openSlot: boolean;
    slotFor: string | null;
    coord: { lat: number; lng: number };
  }) => Promise<boolean>;
}) {
  const [step, setStep] = useState<Step>('place');
  const [place, setPlace] = useState('');
  const [note, setNote] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [openSlot, setOpenSlot] = useState(false);
  const [slotFor, setSlotFor] = useState<Person | null>(null);
  const [error, setError] = useState<string | null>(null);
  const width = useAppWidth();
  const { position, mode } = usePosition();
  const cam = React.useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();

  const coords = `${position.lat.toFixed(5)}, ${position.lng.toFixed(5)}`;

  // ------------------------------------------------------------------ place
  if (step === 'place') {
    return (
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: T.paper }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
          <View style={{ height: 240 }}>
            <MapCanvas width={width} height={240} />
            <MapPin x={width * 0.5} y={140} state="inReach" size={36} />
            <Pressable
              onPress={onCancel}
              style={{
                position: 'absolute', left: GUT, top: TOP, width: 44, height: 44,
                alignItems: 'center', justifyContent: 'center',
                backgroundColor: T.surface, borderWidth: 1, borderColor: T.line,
              }}
            >
              <Icon name="back" size={20} />
            </Pressable>
          </View>

          <View style={{ padding: GUT }}>
            <Type role="meta" color="inkMuted">YOU ARE STANDING AT</Type>
            <TextInput
              value={place}
              onChangeText={setPlace}
              placeholder="Name this place"
              placeholderTextColor={T.line}
              style={[ROLES.display, { color: T.ink, marginTop: 6, paddingVertical: 4 }]}
            />
            <View style={{ height: 1, backgroundColor: T.line, marginBottom: 12 }} />
            <Type role="meta" color="inkMuted">
              {coords}{mode === 'manual' ? '  (set by hand)' : ''}
            </Type>
            <Type role="body" color="inkMuted" style={{ marginTop: 16 }}>
              Echo pins it to this exact spot. The place is the lock, so this is
              where it opens.
            </Type>

            <Pressable
              onPress={() => setStep('photo')}
              disabled={!place.trim()}
              style={{ marginTop: 26, paddingVertical: 15, alignItems: 'center', backgroundColor: place.trim() ? T.wax : T.line }}
            >
              <Type role="label" color="surface">Use this spot</Type>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  // ------------------------------------------------------------------ photo
  if (step === 'photo') {
    if (!permission?.granted) {
      return (
        <View style={{ flex: 1, backgroundColor: T.paper, alignItems: 'center', justifyContent: 'center', padding: GUT * 2 }}>
          <Icon name="camera" size={34} color="glassEdge" />
          <Type role="display" style={{ marginTop: 16, textAlign: 'center' }}>Echo needs the camera</Type>
          <Type role="body" color="inkMuted" style={{ marginTop: 8, textAlign: 'center' }}>
            A capsule opens with a photo, which you line up again when you come back
          </Type>
          <Pressable onPress={requestPermission} style={{ marginTop: 20, paddingVertical: 14, paddingHorizontal: 28, backgroundColor: T.wax }}>
            <Type role="label" color="surface">Allow the camera</Type>
          </Pressable>
          <Pressable onPress={() => setStep('card')} style={{ marginTop: 14 }}>
            <Type role="meta" color="inkMuted">Skip the photo</Type>
          </Pressable>
        </View>
      );
    }

    return (
      <View style={{ flex: 1, backgroundColor: T.ink }}>
        <CameraView ref={cam} style={{ flex: 1 }} facing="back" />
        <View style={{ position: 'absolute', left: 0, right: 0, top: TOP + 10, alignItems: 'center' }}>
          <Type role="label" color="surface">The photo it opens with</Type>
          <Type role="meta" color="glassFog" style={{ marginTop: 4 }}>
            You will line this one up again when you come back
          </Type>
        </View>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 40, alignItems: 'center' }}>
          <Pressable
            onPress={async () => {
              const shot = await cam.current?.takePictureAsync({ quality: 0.7 });
              if (shot?.uri) setPhotoUri(shot.uri);
              setStep('card');
            }}
            style={{
              width: 76, height: 76, borderRadius: 38, backgroundColor: T.wax,
              alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: T.surface,
            }}
          >
            <Icon name="camera" size={28} color="surface" />
          </Pressable>
        </View>
      </View>
    );
  }

  // ------------------------------------------------------------------- card
  if (step === 'card') {
    return (
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: T.paper }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: GUT, paddingBottom: 40 }}>
          <Type role="display">What you are sealing</Type>
          <Type role="meta" color="inkMuted" style={{ marginTop: 6, marginBottom: 16 }}>
            Nobody reads this until the capsule opens, including you
          </Type>

          <View style={{ backgroundColor: T.surface, borderWidth: 1, borderColor: T.line, padding: 16 }}>
            {photoUri && (
              <Image source={{ uri: photoUri }} style={{ width: '100%', height: 170, marginBottom: 14, backgroundColor: T.sand }} resizeMode="cover" />
            )}
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="i want to come back when the water is this loud again"
              placeholderTextColor={T.line}
              multiline
              style={[ROLES.hand, { color: T.ink, minHeight: 90, textAlignVertical: 'top' }]}
            />
          </View>

          <Type role="meta" color="inkMuted" style={{ marginTop: 24, marginBottom: 8 }}>
            WHO THIS ONE IS FOR
          </Type>
          <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: T.surface, borderWidth: 1, borderColor: T.line, padding: 14 }}>
            <Avatar name={me} width={30} />
            <Type role="label" style={{ marginLeft: 10 }}>{me}, your card</Type>
            <View style={{ flex: 1 }} />
            <Padlock width={18} shut color="glassEdge" />
          </View>

          <Pressable
            onPress={() => { setOpenSlot((v) => !v); if (openSlot) setSlotFor(null); }}
            style={{
              marginTop: 8, padding: 14, flexDirection: 'row', alignItems: 'center',
              backgroundColor: openSlot ? T.surface : T.sand,
              borderWidth: 1, borderStyle: openSlot ? 'dashed' : 'solid',
              borderColor: openSlot ? T.glassEdge : T.line,
            }}
          >
            <Icon name={openSlot ? 'plus' : 'close'} size={20} color={openSlot ? 'glassEdge' : 'inkMuted'} />
            <View style={{ marginLeft: 10, flex: 1 }}>
              <Type role="label" color={openSlot ? 'glassEdge' : 'inkMuted'}>
                {openSlot ? 'Leave a slot for someone' : 'Closed off, this one is just yours'}
              </Type>
              <Type role="meta" color="inkMuted">
                {openSlot ? 'They take it by coming here' : 'Tap to leave a slot open'}
              </Type>
            </View>
          </Pressable>

          {/* A slot is for a person, not for whoever turns up. Standing
              somewhere proves you were there and nothing else: without a name
              a stranger could seal a card into this, read yours when it
              opened, and keep it shut by never coming back. */}
          {openSlot && (
            <View style={{ marginTop: 8, padding: 14, backgroundColor: T.surface, borderWidth: 1, borderColor: T.line }}>
              <Type role="meta" color="inkMuted" style={{ marginBottom: 8 }}>WHO IT IS FOR</Type>
              {people.length === 0 ? (
                <Type role="meta" color="wax">Nobody else to leave it for yet</Type>
              ) : (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                  {people.map((p) => {
                    const on = slotFor?.id === p.id;
                    return (
                      <Pressable
                        key={p.id}
                        onPress={() => setSlotFor(on ? null : p)}
                        style={{
                          flexDirection: 'row', alignItems: 'center',
                          marginRight: 8, marginBottom: 8,
                          paddingVertical: 8, paddingHorizontal: 12,
                          backgroundColor: on ? T.glassEdge : T.paper,
                          borderWidth: 1, borderColor: on ? T.glassEdge : T.line,
                        }}
                      >
                        <Avatar name={p.label} width={22} />
                        <Type role="meta" color={on ? 'surface' : 'ink'} style={{ marginLeft: 6 }}>{p.label}</Type>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </View>
          )}

          {error && <Type role="meta" color="wax" style={{ marginTop: 12 }}>{error}</Type>}

          <Pressable
            onPress={async () => {
              setStep('sealing');
              setError(null);
              const ok = await onCreated({
                place: place.trim(), note: note.trim(), photoUri,
                openSlot, slotFor: slotFor?.id ?? null, coord: position,
              });
              if (ok) setStep('done');
              else { setError('Could not seal that. Check the connection and try again.'); setStep('card'); }
            }}
            disabled={!note.trim() || (openSlot && !slotFor)}
            style={{
              marginTop: 24, paddingVertical: 15, alignItems: 'center',
              backgroundColor: note.trim() && !(openSlot && !slotFor) ? T.wax : T.line,
            }}
          >
            <Type role="label" color="surface">Seal it here</Type>
          </Pressable>
          {openSlot && !slotFor && (
            <Type role="meta" color="inkMuted" style={{ textAlign: 'center', marginTop: 8 }}>
              Choose who the slot is for, or close it off
            </Type>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  // --------------------------------------------------------- sealing / done
  return (
    <View style={{ flex: 1, backgroundColor: T.paper, alignItems: 'center', justifyContent: 'center', padding: GUT }}>
      <Bottle width={120} fog={1} cork={step === 'done' ? 'in' : 'hover'} contents />
      {step === 'sealing' ? (
        <>
          <ActivityIndicator color={T.glassEdge} style={{ marginTop: 24 }} />
          <Type role="label" color="glassEdge" style={{ marginTop: 10 }}>Snap the lock shut</Type>
        </>
      ) : (
        <>
          <View style={{ marginTop: 20 }}><Padlock width={26} shut /></View>
          <Type role="display" style={{ marginTop: 16, textAlign: 'center' }}>{place}</Type>
          <Type role="body" color="inkMuted" style={{ marginTop: 8, textAlign: 'center' }}>
            Sealed. It opens when you are standing here again
          </Type>
          <Type role="tag" color="inkMuted" style={{ marginTop: 10 }}>
            {openSlot && slotFor
              ? `One card in, one slot waiting for ${slotFor.label}`
              : 'One card in, closed off'}
          </Type>
          <Pressable onPress={onCancel} style={{ marginTop: 26, paddingVertical: 14, paddingHorizontal: 34, backgroundColor: T.wax }}>
            <Type role="label" color="surface">Done</Type>
          </Pressable>
        </>
      )}
    </View>
  );
}
