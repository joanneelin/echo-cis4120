module.exports = {
  preset: 'jest-expo',

  // The gate and Supabase tests run under plain node, not jest.
  testMatch: ['**/__tests__/**/*.test.tsx'],

  // Reanimated 4 ships a resolver rather than a mock: it swaps the native-only
  // modules for their web implementations so they can run off a device.
  resolver: './node_modules/react-native-reanimated/jest/resolver.js',

  // Gesture handler installs UI-runtime bindings on startup, which has no
  // meaning off a device. Its own setup file stubs that out.
  setupFiles: ['./node_modules/react-native-gesture-handler/jestSetup.js'],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],

  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg|react-native-reanimated|react-native-worklets|react-native-gesture-handler))',
  ],
};
