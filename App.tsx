import React, { useEffect, useState } from 'react';
import { View, Pressable, ActivityIndicator, ScrollView } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useFonts } from 'expo-font';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { Fraunces_600SemiBold } from '@expo-google-fonts/fraunces';
import { Caveat_500Medium } from '@expo-google-fonts/caveat';

import { T } from './src/theme';
import { Type } from './src/components/Type';
import { HelloStyles } from './src/screens/HelloStyles';
import { Home } from './src/screens/Home';
import { Approach } from './src/screens/Approach';
import { Retake } from './src/screens/Retake';
import { Unlocked } from './src/screens/Unlocked';
import { SealCanvas } from './src/screens/SealCanvas';
import { SealProof } from './src/screens/SealProof';
import { PositionProvider, usePosition } from './src/location/PositionProvider';
import { DevControl } from './src/components/DevControl';
import { usePresence } from './src/presence/usePresence';
import { useAuth, whoAmI, DEMO_ACCOUNTS } from './src/supabase/auth';
import { DEMO_CAPSULE, THEM } from './src/data/capsules';

type ScreenName = 'home' | 'approach' | 'retake' | 'unlocked' | 'seal' | 'proof' | 'styles';
const SCREENS: ScreenName[] = ['home', 'approach', 'retake', 'unlocked', 'seal', 'proof', 'styles'];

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
        <PositionProvider capsule={DEMO_CAPSULE.coord} initialMode="manual" initialDistanceM={1200}>
          <Shell />
        </PositionProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function Shell() {
  const [screen, setScreen] = useState<ScreenName>('home');
  const [retakeUri, setRetakeUri] = useState<string | null>(null);
  const auth = useAuth();
  const { stage } = usePosition();
  const presence = usePresence(DEMO_CAPSULE.id, auth.session);

  // Presence follows the proximity gate rather than a button, which is what
  // requirement 4 means by "without either person tapping anything".
  const { setAtSpot } = presence;
  useEffect(() => { setAtSpot(stage === 'atSpot'); }, [stage, setAtSpot]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: T.paper }}>
      <View style={{ flex: 1 }}>
        {screen === 'home' && <Home onOpen={() => setScreen('approach')} />}
        {screen === 'approach' && (
          <Approach
            capsule={DEMO_CAPSULE}
            presence={presence}
            onBack={() => setScreen('home')}
            onRetake={() => setScreen('retake')}
          />
        )}
        {screen === 'retake' && (
          <Retake
            onBack={() => setScreen('approach')}
            onCaptured={(uri) => { setRetakeUri(uri); setScreen('unlocked'); }}
          />
        )}
        {screen === 'unlocked' && <Unlocked retakeUri={retakeUri} onAddLayer={() => setScreen('seal')} />}
        {screen === 'seal' && <SealCanvas onDone={() => setScreen('home')} />}
        {screen === 'proof' && <SealProof session={auth.session} />}
        {screen === 'styles' && <HelloStyles />}
      </View>

      <AccountBar auth={auth} presence={presence} />
      <DevControl />
      <ScrollView horizontal showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0, borderTopWidth: 1, borderTopColor: T.line, backgroundColor: T.surface }}>
        {SCREENS.map((n) => (
          <Pressable key={n} onPress={() => setScreen(n)} style={{ paddingVertical: 10, paddingHorizontal: 13 }}>
            <Type role="meta" color={screen === n ? 'glassEdge' : 'inkMuted'}>{n}</Type>
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

/** Which of the two demo accounts this phone is. One tap each, because on demo
 *  day there are two phones and no time to type. */
function AccountBar({
  auth, presence,
}: { auth: ReturnType<typeof useAuth>; presence: ReturnType<typeof usePresence> }) {
  const me = whoAmI(auth.session);
  const local = presence.backend === 'local';

  return (
    <View
      style={{
        flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap',
        paddingHorizontal: 13, paddingVertical: 6,
        backgroundColor: T.sand, borderTopWidth: 1, borderTopColor: T.line,
      }}
    >
      <Type role="meta" color="inkMuted">
        {local ? 'no backend, running locally' : `signed in as ${me}`}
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

      {/* Local mode only. With Supabase, the policy means this phone physically
          cannot write the other person's presence row, so the button would be
          a lie. The second phone does it. */}
      {local && !presence.themHere && (
        <Pressable onPress={presence.themArriveLocally} style={{ paddingHorizontal: 8, paddingVertical: 4 }}>
          <Type role="meta" color="wax">{THEM} arrives</Type>
        </Pressable>
      )}

      {auth.error && (
        <Type role="meta" color="wax" style={{ width: '100%', marginTop: 4 }}>{auth.error}</Type>
      )}
    </View>
  );
}
