import React, { useRef, useState } from 'react';
import { View, Pressable, Image, StyleSheet, useWindowDimensions, ActivityIndicator } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import Svg, { Path } from 'react-native-svg';
import { Type } from '../components/Type';
import { Icon } from '../components/Icon';
import { T, GUT } from '../theme';
import { COPY } from '../data/capsules';
import { ORIGINAL_PHOTO, ORIGINAL_ASPECT, OVERLAY_OPACITY } from '../data/originalPhoto';

/** Requirement 5. The retake is what keeps the unlock from being a geofence
 *  notification: you have to stand where the first photo was taken and line the
 *  shot up again, which is a thing a place can verify and a pin cannot. */
export function Retake({ onCaptured, onBack }: { onCaptured: (uri: string) => void; onBack: () => void }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [busy, setBusy] = useState(false);
  const cam = useRef<CameraView>(null);
  const { width } = useWindowDimensions();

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
      <CameraView ref={cam} style={StyleSheet.absoluteFill} facing="back" />

      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: frameW, height: frameH }}>
          {ORIGINAL_PHOTO ? (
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

        <Type role="label" color="surface" style={{ marginTop: 18 }}>{COPY.retake}</Type>
        <Type role="meta" color="glassFog" style={{ marginTop: 4 }}>
          The old photo is the faint one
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

/** Stands in for the original while no photograph is committed. Drawn, on
 *  palette, and the same aspect ratio, so the alignment behaviour is real. */
function StandInOriginal({ width, height }: { width: number; height: number }) {
  return (
    <View style={{ width, height, opacity: OVERLAY_OPACITY, backgroundColor: T.paper }}>
      <Svg width={width} height={height} viewBox="0 0 300 400">
        <Path d="M0 0 H300 V400 H0 Z" fill={T.sand} />
        <Path d="M96 400 V120 C96 96 104 72 112 60 C120 72 128 96 128 120 V400 Z" fill={T.glassEdge} />
        <Path d="M176 400 V150 C176 122 184 96 192 84 C200 96 208 122 208 150 V400 Z" fill={T.glassEdge} />
        <Path d="M0 340 H300" stroke={T.inkMuted} strokeWidth={8} />
      </Svg>
      <View style={{ position: 'absolute', bottom: 10, left: 0, right: 0, alignItems: 'center' }}>
        <Type role="meta" color="ink">stand-in for the sealed photo</Type>
      </View>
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
