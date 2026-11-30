# Echo

A single-phone memory capsule demo built with React Native, Expo, and TypeScript.
Play as Joanne returning to Prairie Creek and simulate Mia's arrival on the same phone.

## Run it

```bash
npm install
npx expo start
```

Open **Expo Go** on a phone and scan the QR code. No Xcode, no Android Studio
and no native build: every library here ships inside Expo Go.

```bash
npm test          # the proximity gate, pure functions, no phone needed
npm run typecheck
```

`npx expo start --web` runs it in a browser. Everything works there except the
seal, which needs two fingers.

## Layout

```
App.tsx                      screens, the status bars, and the gate wiring
src/theme.ts                 10 colours, 9 type roles. Everything resolves here
src/location/gate.ts         distance, thresholds, hysteresis. Pure, tested
src/location/PositionProvider.tsx   publishes one distance, GPS or hand-set
src/presence/usePresence.ts  Mia's simulated arrival and notification state
src/components/              the drawn art: bottle, icons, map, ladder
src/screens/                 home, approach, retake, unlocked, seal, styles
```

Start with `src/location/gate.ts`. It is the only real logic in the project and
it has tests, so it can be read and changed without a phone in your hand.

## How the proximity gate works

Three states, by distance to the capsule: over 1 km is sealed, under 1 km is in
reach, under 15 m is at the spot.

15 m rather than something tighter because phone GPS is accurate to roughly
5 to 20 m in the open and worse under cover. The gate also has hysteresis, so a
fix that wanders a few metres while the phone sits still does not make the
state flicker.

The distance itself comes from one of two places, chosen in the dark strip at
the bottom of the screen: the real GPS via `expo-location`, or a value set by
hand. Everything downstream is identical either way. The hand-set source exists
because GPS cannot resolve room-scale distance indoors, where it falls back to
wifi positioning.

## Single-phone walkthrough

1. Open Prairie Creek and tap the dark distance strip. Choose **240 m** to see the capsule come into reach, then **8 m** to arrive.
2. Tap **Mia arrives**, then **Recreate the moment**. Allow camera access and take the photo.
3. Turn over the cards, tap **Add a new layer, and reseal it**, then pinch and drag the memory into the bottle.
4. Tap **Done** to return home at the starting distance for another walkthrough.

The cards are bundled sample content. Mia's presence and the current photo URI stay in app memory.

## Photos

No photographs are committed. The camera overlay falls back to a drawn stand-in
at the right aspect ratio, so the screen works without one. To use a real photo
see the comment at the top of `src/data/originalPhoto.ts`. `assets/capsule/` is
gitignored.

All other art, the bottle, the icons, the map and the avatars, is drawn as SVG
in `src/components/`, so the app ships no image files at all.
