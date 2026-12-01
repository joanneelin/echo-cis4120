jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'));

// Gesture handler installs UI-runtime bindings at module load, which throws
// off a device. It is stubbed out rather than worked around, because jest
// cannot drive a pinch or a drag anyway: these tests check that the screens
// render, not that the gestures behave. Gesture behaviour needs a phone.
jest.mock('react-native-gesture-handler', () => {
  const React = require('react');
  const { View } = require('react-native');
  const chainable = () => {
    const g = {};
    for (const m of ['onStart', 'onUpdate', 'onEnd', 'onBegin', 'onFinalize',
                     'enabled', 'minDuration', 'minDistance', 'shouldCancelWhenOutside']) {
      g[m] = () => g;
    }
    return g;
  };
  return {
    GestureHandlerRootView: View,
    GestureDetector: ({ children }) => React.createElement(View, null, children),
    Gesture: {
      Pan: chainable, Pinch: chainable, Tap: chainable, LongPress: chainable,
      Simultaneous: (...g) => g[0],
      Exclusive: (...g) => g[0],
      Race: (...g) => g[0],
    },
  };
});


// The camera needs a device. Everything else about Retake and CreateCapsule
// is worth rendering, so stand the preview in rather than skip the screens.
jest.mock('expo-camera', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    CameraView: React.forwardRef((props, ref) => React.createElement(View, props)),
    useCameraPermissions: () => [{ granted: true, status: 'granted' }, jest.fn()],
  };
});

jest.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  watchPositionAsync: jest.fn(async () => ({ remove: jest.fn() })),
  Accuracy: { BestForNavigation: 6 },
}));

// Silence the Reanimated layout-animation warning, which is noise off-device.
jest.spyOn(console, 'warn').mockImplementation((msg, ...rest) => {
  if (typeof msg === 'string' && /Reanimated|useNativeDriver/.test(msg)) return;
  // eslint-disable-next-line no-console
  console.info(msg, ...rest);
});
