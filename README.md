# Echo

A phone app for memory capsules pinned to a place. Two people photograph a
moment and each seal a private message into a capsule fixed to those
coordinates. It stays sealed until both of them are back at the spot together,
or until a backstop date passes. On opening, the original photo is laid over
the live camera so the shot can be lined up again, and the new photo goes in as
another layer.

React Native, Expo, TypeScript, Supabase.

## Run it

```bash
npm install
npx expo start
```

Open **Expo Go** on a phone and scan the QR code. No Xcode, no Android Studio
and no native build: every library here ships inside Expo Go.

```bash
npm test            # the proximity gate, pure functions, no phone needed
npm run test:db     # the sealed-cards policy, against the real project
npm run test:create # sealing a capsule, photo upload, layers persisting
npm run typecheck
```

The two database tests run against the real project and reset it when they
finish, so they are safe to run at any time. Run them whenever a policy
changes: every policy bug so far has been invisible until something signed in
and tried the real operation.

`npx expo start --web` runs it in a browser. Everything works there except the
seal, which needs two fingers.

## Layout

```
App.tsx                      screens, the status bars, and the gate wiring
src/theme.ts                 10 colours, 9 type roles. Everything resolves here
src/location/gate.ts         distance, thresholds, hysteresis. Pure, tested
src/location/PositionProvider.tsx   publishes one distance, GPS or hand-set
src/presence/usePresence.ts  who is at the spot, local or over Realtime
src/supabase/schema.sql      tables, the unlock rule, the security policies
src/components/              the drawn art: bottle, icons, map, ladder
src/screens/                 home, approach, retake, unlocked, seal, styles
```

Start with `src/location/gate.ts`. It is the only real logic in the project and
it has tests, so it can be read and changed without a phone in your hand.

## How the proximity gate works

Three states, by distance to the capsule: over 1 km is sealed, under 1 km is in
reach, under 15 m is at the spot. Arriving is what opens a capsule.

15 m rather than something tighter because phone GPS is accurate to roughly
5 to 20 m in the open and worse under cover. The gate also has hysteresis, so a
fix that wanders a few metres while the phone sits still does not make the
state flicker.

The distance itself comes from one of two places, chosen in the dark strip at
the bottom of the screen: the real GPS via `expo-location`, or a value set by
hand. Everything downstream is identical either way. The hand-set source exists
because GPS cannot resolve room-scale distance indoors, where it falls back to
wifi positioning.

## How the seal works

A capsule's private cards are withheld by the database, not by the interface.
`capsule_is_open()` is true when you are at the spot, or when the backstop date
has passed, and the select policy on `sealed_cards` releases the other person's
card only when that holds. The same gate covers `layers`.

So a client asking for a sealed card gets a response that simply does not
contain it. `npm run test:db` checks exactly this, and the `proof` screen in the
app prints the raw response.

A client can only ever write its own presence row, and can only join a capsule
it created, so one account cannot read another's sealed cards.

### A note on writing policies here

Twice now a policy has broken by reading another table that has its own policy:
once where `capsule_members` queried itself and recursed, once where joining a
capsule required already being a member of it. Both were silent at write time
and only turned up when a test signed in and tried the real operation.

The rule: **a policy that reads another RLS-protected table must go through a
`security definer` function.** `is_member()` and `is_capsule_creator()` exist
for exactly that.

## Backend setup

See `SUPABASE_SETUP.md`. Two steps in there fail silently if missed:

- `presence` must be in the `supabase_realtime` publication
- `presence` needs `replica identity full`. Presence changes arrive as UPDATEs,
  and Realtime evaluates the security policy against the row before delivering
  it. With the default replica identity it receives only the primary key,
  cannot evaluate, and drops the event with no error anywhere

A free Supabase project also pauses after about a week of no traffic.

## Photos

No photographs are committed. The camera overlay falls back to a drawn stand-in
at the right aspect ratio, so the screen works without one. To use a real photo
see the comment at the top of `src/data/originalPhoto.ts`. `assets/capsule/` is
gitignored.

All other art, the bottle, the icons, the map and the avatars, is drawn as SVG
in `src/components/`, so the app ships no image files at all.
