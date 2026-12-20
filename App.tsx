import React, { useCallback, useEffect, useState } from 'react';
import { View, Pressable, ActivityIndicator, ScrollView } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useFonts } from 'expo-font';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { Fraunces_600SemiBold } from '@expo-google-fonts/fraunces';
import { Caveat_500Medium } from '@expo-google-fonts/caveat';

import { T } from './src/theme';
import { PHONE, FrameContext, useFrameFor } from './src/layout';
import { Type } from './src/components/Type';
import { HelloStyles } from './src/screens/HelloStyles';
import { Home } from './src/screens/Home';
import { Approach } from './src/screens/Approach';
import { Retake } from './src/screens/Retake';
import { Unlocked } from './src/screens/Unlocked';
import { SealCanvas } from './src/screens/SealCanvas';
import { Compose } from './src/screens/Compose';
import type { Item } from './src/components/CanvasItem';
import { SealProof } from './src/screens/SealProof';
import { CreateCapsule } from './src/screens/CreateCapsule';
import { PositionProvider } from './src/location/PositionProvider';
import { useDistanceTo } from './src/location/useDistance';
import { DevControl } from './src/components/DevControl';
import { usePresence } from './src/presence/usePresence';
import { useCapsule } from './src/data/useCapsule';
import { useCapsuleList } from './src/data/useCapsuleList';
import { useNearbyOpen, OpenCapsule } from './src/data/useNearbyOpen';
import { usePeople } from './src/data/usePeople';
import { TakeSlot } from './src/screens/TakeSlot';
import { usePosition } from './src/location/PositionProvider';
import { createCapsule } from './src/supabase/createCapsule';
import { useAuth, whoAmI, whoElse, DEMO_ACCOUNTS } from './src/supabase/auth';
import { DEMO_CAPSULE, Capsule } from './src/data/capsules';

/** The flow is a sequence, not a menu. Each screen is reached only from the
 *  one before it, so the prototype cannot be walked into a state the real app
 *  could never produce. The style guide and the proof screen sit outside it,
 *  because neither is part of the story. */
type Screen = 'home' | 'approach' | 'retake' | 'unlocked' | 'compose' | 'seal' | 'create' | 'takeSlot' | 'styles' | 'proof';

export default function App() {
  const [loaded] = useFonts({
    Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold,
    Fraunces_600SemiBold, Caveat_500Medium,
  });

  if (!loaded) {
    return (
      <View style={{ flex: 1, backgroundColor: T.paper, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={T.glassEdge} />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <PositionProvider initialNear={DEMO_CAPSULE.coord} initialMode="manual" initialDistanceM={1200}>
          <PhoneFrame>
            <Shell />
          </PhoneFrame>
        </PositionProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/** On a phone, the whole screen. In a wide browser window, a phone-sized
 *  frame scaled to fit the window, so the app looks as it does on a phone and
 *  the page does not scroll. */
function PhoneFrame({ children }: { children: React.ReactNode }) {
  const frame = useFrameFor();
  if (!frame.framed) {
    return <FrameContext.Provider value={frame}><View style={{ flex: 1 }}>{children}</View></FrameContext.Provider>;
  }
  return (
    <FrameContext.Provider value={frame}>
      <View style={{ flex: 1, backgroundColor: T.sand, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: PHONE.w * frame.scale, height: PHONE.h * frame.scale }}>
          <View
            style={{
              width: PHONE.w, height: PHONE.h,
              transform: [{ scale: frame.scale }], transformOrigin: 'top left',
              borderRadius: 28, overflow: 'hidden', backgroundColor: T.paper,
              borderWidth: 1, borderColor: T.line,
              boxShadow: '0 20px 60px rgba(28, 35, 33, 0.18)',
            }}
          >
            {children}
          </View>
        </View>
      </View>
    </FrameContext.Provider>
  );
}

function Shell() {
  const [screen, setScreen] = useState<Screen>('home');
  const [retakeUri, setRetakeUri] = useState<string | null>(null);
  const [layerItems, setLayerItems] = useState<Item[]>([]);
  const auth = useAuth();

  // Which capsule is being opened. It used to be hardcoded, so tapping any row
  // on the home screen opened the same one.
  const [open, setOpen] = useState<Capsule>(DEMO_CAPSULE);

  const { stage } = useDistanceTo(open.coord);
  const presence = usePresence(open.id, auth.session);
  const capsule = useCapsule(open.id, auth.session, presence.everyoneHere);
  const list = useCapsuleList(auth.session, presence.everyoneHere);
  const { position } = usePosition();
  const nearby = useNearbyOpen(auth.session, position);
  const [slot, setSlot] = useState<OpenCapsule | null>(null);
  const people = usePeople(auth.session);

  // Presence follows the proximity gate rather than a tap: arriving somewhere
  // is the event, so nobody has to tell the app they got there.
  const { setAtSpot } = presence;
  useEffect(() => { setAtSpot(stage === 'atSpot'); }, [stage, setAtSpot]);

  // Walking away closes the capsule again, so the screens that only exist
  // while it is open cannot be left on screen after it reseals.
  useEffect(() => {
    if (stage !== 'atSpot' && ['retake', 'unlocked', 'compose', 'seal'].includes(screen)) {
      setScreen('approach');
    }
  }, [stage, screen]);

  const onCreated = useCallback(
    async (input: Parameters<typeof createCapsule>[1]) => {
      const ok = await createCapsule(auth.session, input);
      if (ok) await list.refresh();
      return ok;
    },
    [auth.session, list],
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: T.paper }}>
      <View style={{ flex: 1 }}>
        {screen === 'home' && (
          <Home
            capsules={list.capsules}
            me={whoAmI(auth.session)}
            openNearby={nearby.capsules}
            onOpen={(c) => { setOpen(c); setScreen('approach'); }}
            onCreate={() => setScreen('create')}
            onTakeSlot={(c) => { setSlot(c); setScreen('takeSlot'); }}
          />
        )}
        {screen === 'approach' && (
          <Approach
            capsule={open}
            presence={presence}
            me={whoAmI(auth.session)}
            them={whoElse(auth.session)}
            onBack={() => setScreen('home')}
            onRetake={() => setScreen('retake')}
          />
        )}
        {screen === 'retake' && (
          <Retake
            originalUrl={capsule.originalUrl}
            onBack={() => setScreen('approach')}
            onCaptured={(uri) => { setRetakeUri(uri); setScreen('unlocked'); }}
          />
        )}
        {screen === 'unlocked' && (
          <Unlocked
            capsuleId={open.id}
            cards={capsule.cards}
            layers={capsule.layers}
            loading={capsule.loading}
            me={whoAmI(auth.session)}
            them={whoElse(auth.session)}
            onRefresh={capsule.refresh}
            onAddLayer={() => setScreen('compose')}
          />
        )}
        {screen === 'compose' && (
          <Compose
            photoUri={retakeUri}
            onBack={() => setScreen('unlocked')}
            onDone={(items) => { setLayerItems(items); setScreen('seal'); }}
          />
        )}
        {screen === 'seal' && (
          <SealCanvas
            items={layerItems}
            retakeUri={retakeUri}
            solo={presence.solo}
            addLayer={capsule.addLayer}
            // Back to the map. Returning to the capsule put the "add a
            // layer" button straight back in front of you, which read as a
            // loop with no way out.
            onDone={() => { setLayerItems([]); setRetakeUri(null); setScreen('home'); }}
          />
        )}
        {screen === 'create' && (
          <CreateCapsule
            me={whoAmI(auth.session)}
            people={people}
            onCancel={() => { void list.refresh(); setScreen('home'); }}
            onCreated={onCreated}
          />
        )}
        {screen === 'takeSlot' && slot && (
          <TakeSlot
            capsule={slot}
            me={whoAmI(auth.session)}
            join={nearby.join}
            onCancel={() => { setSlot(null); setScreen('home'); }}
            onJoined={async () => { setSlot(null); await list.refresh(); setScreen('home'); }}
          />
        )}
        {screen === 'styles' && <HelloStyles />}
        {screen === 'proof' && <SealProof session={auth.session} />}
      </View>

      <AccountBar auth={auth} backend={presence.backend} />
      <DevControl
        capsules={list.capsules}
        near={open}
        showing={screen === 'styles' || screen === 'proof' ? screen : 'app'}
        onShow={(what) => setScreen(what === 'app' ? 'home' : what)}
      />
    </SafeAreaView>
  );
}

function AccountBar({ auth, backend }: { auth: ReturnType<typeof useAuth>; backend: 'supabase' | 'local' }) {
  return (
    <View
      style={{
        flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap',
        paddingHorizontal: 13, paddingVertical: 6,
        backgroundColor: T.sand, borderTopWidth: 1, borderTopColor: T.line,
      }}
    >
      <Type role="meta" color="inkMuted">
        {backend === 'local' ? 'demo only, nothing saved' : `signed in as ${whoAmI(auth.session)}`}
      </Type>
      <View style={{ flex: 1 }} />
      {auth.session ? (
        <Pressable onPress={auth.signOut} style={{ paddingHorizontal: 8, paddingVertical: 4 }}>
          <Type role="meta" color="wax">sign out</Type>
        </Pressable>
      ) : (
        DEMO_ACCOUNTS.map((a) => (
          <Pressable key={a.email} onPress={() => auth.signInAs(a.email)} style={{ paddingHorizontal: 8, paddingVertical: 4 }}>
            <Type role="meta" color="glassEdge">be {a.label}</Type>
          </Pressable>
        ))
      )}
      {auth.error && <Type role="meta" color="wax" style={{ width: '100%', marginTop: 4 }}>{auth.error}</Type>}
    </View>
  );
}
