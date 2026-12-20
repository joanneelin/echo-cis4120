import React, { useRef, useState } from 'react';
import { View, Pressable, Image, StyleSheet, ActivityIndicator } from 'react-native';
import { useAppWidth } from '../layout';
import { CameraView, useCameraPermissions } from 'expo-camera';
import Svg, { Path } from 'react-native-svg';
import { Type } from '../components/Type';
import { Icon } from '../components/Icon';
import { T, GUT } from '../theme';
import { COPY } from '../data/capsules';
import { ORIGINAL_PHOTO, ORIGINAL_ASPECT, OVERLAY_OPACITY } from '../data/originalPhoto';

/** The camera, with the capsule's original photo laid over the live preview so
 *  the shot can be lined up again from the same spot. */
export function Retake({
  onCaptured, onBack, originalUrl,
}: {
  onCaptured: (uri: string) => void;
  onBack: () => void;
  /** The photo this capsule was sealed with, if it has one. */
  originalUrl?: string | null;
}) {
  const [permission, requestPermission] = useCameraPermissions();
  const [busy, setBusy] = useState(false);
  const cam = useRef<CameraView>(null);
  const width = useAppWidth();

  // The overlay keeps the original's aspect ratio rather than filling the
  // screen, because a stretched reference would make the alignment meaningless.
  const frameW = width - GUT * 2;
  const frameH = frameW / ORIGINAL_ASPECT;

  if (!permission) {
    return <Centered><ActivityIndicator color={T.glassEdge} /></Centered>;
  }

  if (!permission.granted) {
    return (
      <Centered>
        <Icon name="camera" size={34} color="glassEdge" />
        <Type role="display" style={{ marginTop: 16, textAlign: 'center' }}>
          Echo needs the camera
        </Type>
        <Type role="body" color="inkMuted" style={{ marginTop: 8, textAlign: 'center' }}>
          The capsule opens when you line this shot up with the one it was sealed
          with, so the camera is the lock, not a convenience
        </Type>
        <Pressable
          onPress={requestPermission}
          style={{ marginTop: 20, paddingVertical: 14, paddingHorizontal: 28, backgroundColor: T.wax }}
        >
          <Type role="label" color="surface">Allow the camera</Type>
        </Pressable>
        <Pressable onPress={onBack} style={{ marginTop: 14 }}>
          <Type role="meta" color="inkMuted">Not now</Type>
        </Pressable>
      </Centered>
    );
  }

  const shoot = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const shot = await cam.current?.takePictureAsync({ quality: 0.7 });
      if (shot?.uri) onCaptured(shot.uri);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: T.ink }}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        {/* The camera lives inside the frame rather than behind it. It used
            to fill the screen while the brackets sat over the middle, so what
            you lined up was not what the camera was pointed at. */}
        <View style={{ width: frameW, height: frameH, overflow: 'hidden', backgroundColor: '#000' }}>
          <CameraView ref={cam} style={StyleSheet.absoluteFill} facing="back" />
          {originalUrl ? (
            <Image
              source={{ uri: originalUrl }}
              style={{ width: '100%', height: '100%', opacity: OVERLAY_OPACITY }}
              resizeMode="cover"
            />
          ) : ORIGINAL_PHOTO ? (
            <Image
              source={ORIGINAL_PHOTO}
              style={{ width: '100%', height: '100%', opacity: OVERLAY_OPACITY }}
              resizeMode="cover"
            />
          ) : (
            <StandInOriginal width={frameW} height={frameH} />
          )}
          <CornerMarks />
        </View>

        <Type role="label" color="surface" style={{ marginTop: 20 }}>{COPY.retake}</Type>
        <Type role="meta" color="glassFog" style={{ marginTop: 4 }}>
          {originalUrl || ORIGINAL_PHOTO
            ? 'The old photo is the faint one'
            : 'Line it up inside the brackets'}
        </Type>
      </View>

      <Pressable
        onPress={onBack}
        style={{
          position: 'absolute', left: GUT, top: GUT + 8,
          width: 44, height: 44, alignItems: 'center', justifyContent: 'center',
          backgroundColor: T.surface,
        }}
      >
        <Icon name="back" size={20} />
      </Pressable>

      <View style={{ alignItems: 'center', paddingBottom: 34 }}>
        <Pressable
          onPress={shoot}
          disabled={busy}
          style={{
            width: 76, height: 76, borderRadius: 38,
            backgroundColor: busy ? T.waxPress : T.wax,
            alignItems: 'center', justifyContent: 'center',
            borderWidth: 4, borderColor: T.surface,
          }}
        >
          {busy ? <ActivityIndicator color={T.surface} /> : <Icon name="camera" size={28} color="surface" />}
        </Pressable>
      </View>
    </View>
  );
}

/** Four L brackets at the corners of the reference frame. These are what you
 *  actually align against, because the photo itself is too faint to aim with. */
function CornerMarks() {
  const arm = 26;
  const t = 3;
  const base = { position: 'absolute' as const, backgroundColor: T.wax };
  return (
    <>
      {([
        { top: 0, left: 0 }, { top: 0, right: 0 },
        { bottom: 0, left: 0 }, { bottom: 0, right: 0 },
      ] as const).map((pos, i) => (
        <View key={i} style={{ position: 'absolute', width: arm, height: arm, ...pos }}>
          <View style={[base, { width: arm, height: t, top: 'top' in pos ? 0 : undefined, bottom: 'bottom' in pos ? 0 : undefined }]} />
          <View style={[base, { width: t, height: arm, left: 'left' in pos ? 0 : undefined, right: 'right' in pos ? 0 : undefined }]} />
        </View>
      ))}
    </>
  );
}

/** Shown when a capsule has no sealed photo to line up against, which is true
 *  of the seeded ones. It used to draw two trees, which at 38% opacity over a
 *  camera feed read as two green smears rather than as a missing photo. An
 *  empty frame that says so is more use: the corner marks still work, so the
 *  framing behaviour is real, and nothing pretends to be a photograph. */
function StandInOriginal({ width, height }: { width: number; height: number }) {
  return (
    <View
      style={{
        width, height, alignItems: 'center', justifyContent: 'center',
        borderWidth: 1, borderColor: T.surface, borderStyle: 'dashed',
      }}
    >
      <Type role="meta" color="surface" style={{ textAlign: 'center', opacity: 0.85 }}>
        no photo was sealed with this one
      </Type>
      <Type role="meta" color="glassFog" style={{ textAlign: 'center', marginTop: 4, opacity: 0.85 }}>
        frame it however you like
      </Type>
    </View>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <View style={{ flex: 1, backgroundColor: T.paper, alignItems: 'center', justifyContent: 'center', padding: GUT * 2 }}>
      {children}
    </View>
  );
}
