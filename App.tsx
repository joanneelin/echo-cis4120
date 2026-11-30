import React, { useState } from 'react';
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
import { PositionProvider, usePosition } from './src/location/PositionProvider';
import { DevControl } from './src/components/DevControl';
import { usePresence } from './src/presence/usePresence';
import { DEMO_CAPSULE, THEM } from './src/data/capsules';

type ScreenName = 'home' | 'approach' | 'retake' | 'unlocked' | 'seal' | 'styles';
const SCREENS: ScreenName[] = ['home', 'approach', 'retake', 'unlocked', 'seal', 'styles'];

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
  const { stage, setManualDistance } = usePosition();
  const presence = usePresence(stage === 'atSpot');

  function finishDemo() {
    setRetakeUri(null);
    setManualDistance(1200);
    setScreen('home');
  }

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
        {screen === 'seal' && <SealCanvas onDone={finishDemo} />}
        {screen === 'styles' && <HelloStyles />}
      </View>

      {screen === 'approach' && stage === 'atSpot' && !presence.themHere && (
        <Pressable accessibilityRole="button" onPress={presence.arrive}
          style={{ backgroundColor: T.sand, padding: 12, alignItems: 'center' }}>
          <Type role="label" color="wax">{THEM} arrives</Type>
        </Pressable>
      )}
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
