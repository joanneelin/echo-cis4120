# Echo, coded prototype

CIS 4120 final project. The implementation prototype for the six technical
requirements approved at Meeting II, listed in
`../echo-technical-requirements.md`.

## Run it

```bash
npm install
npx expo start
```

Then open **Expo Go** on a phone and scan the QR code. Nothing else is needed:
no Xcode, no Android Studio, no `eas build`, no Apple developer account. Every
library Echo uses ships inside Expo Go, which became true the moment the vendor
map was cut from the requirements.

```bash
npm test          # the proximity gate's numbers, no phone needed
npm run test:db   # the sealed-cards policy, against the real project
npm run typecheck
```

## Running it on a computer instead

```bash
npx expo start --web
```

Everything works in a browser except the seal gesture, which needs two fingers
and so needs a phone. The retake screen uses the webcam, which is enough to
check the overlay and the corner marks.

Useful for development, but **the demo has to be on phones**: the assignment's
demo checklist says no mobile apps on laptops.

## Where each requirement lives

| # | Requirement | Files | State |
|---|---|---|---|
| 1 | Hello world | `App.tsx` | done |
| 2 | Hello styles | `src/screens/HelloStyles.tsx`, `src/theme.ts` | done |
| 3 | Three-stage proximity gate | `src/location/gate.ts`, `PositionProvider.tsx`, `src/components/DevControl.tsx` | done |
| 4 | Two people at once, sealed until both | `src/presence/usePresence.ts`, `src/supabase/schema.sql` | done, 9 checks pass against the live project |
| 5 | Camera overlay and retake | `src/screens/Retake.tsx`, `src/data/originalPhoto.ts` | done |
| 6 | Pinch and drag to seal | `src/screens/SealCanvas.tsx`, `src/components/Bottle.tsx` | done |

The flow runs end to end: home, walk in, arrive alone, nudge, both present and
the glass clears, retake the photo, read what was sealed, add a layer, pinch it
back into the bottle, corked and locked, home.

`src/screens/Unlocked.tsx` is the reveal in the middle. It is not one of the six
requirements, but without it the camera and the seal have nothing between them.

## The photo the retake lines up against

`assets/moment` has two identifiable people in it and the team's consent check is
still open, so **no photograph of a person is committed to this repo.** The
overlay falls back to a drawn stand-in at the same aspect ratio, so the feature
works and demos either way.

To use the real one, see the comment at the top of `src/data/originalPhoto.ts`.
It is one `require` to change, and `assets/capsule/` is gitignored. Convert HEIC
to JPG first: `Image` will not render HEIC reliably.

Set `ORIGINAL_ASPECT` in that file to the real photo's width over height, or the
retake is being aligned against a stretched reference.

## The art is a port, not a redraw

`src/components/Bottle.tsx`, `Icon.tsx` and `MapCanvas.tsx` carry the same path
data as `../figma-plugin/code.js`, and `src/theme.ts` carries the same ten
colours and nine type roles. The Figma prototype and the coded one are the same
geometry, so they cannot drift. Nothing here is sourced or generated art.

## Requirement 3, how the demo works

The app asks one question, "how far am I from this capsule", and the answer
comes from one of two places:

- **set by hand** for the live demo. GPS cannot resolve room-scale distance
  indoors, so the classroom demo sets the number directly from the dark strip at
  the bottom of the screen.
- **the real GPS** via `expo-location`, for the recorded video shot outdoors.

Everything past that number is the real app: the haversine distance, the three
thresholds, the hysteresis, the ladder and every screen. That is the whole of
what gets hardcoded.

The gate has hysteresis (`HYSTERESIS` in `gate.ts`) because a GPS fix wanders by
a few metres on its own, and without it the unlock chatters while the phone sits
still on a table.

## Requirement 4, and how to prove it

Presence is rows in Postgres, and the unlock rule is a row-level security
policy, not app code. `npm run test:db` signs in as both demo accounts and
checks the real responses:

```
ok  sealed: the response contains one card, mine, and not the other
ok  one phone cannot write the other person's presence row
ok  capsule_is_open flips to true once both are at the spot
ok  open: the other person's card is now in the response
ok  walking away reseals it, and the card stops being delivered
ok  the other phone's arrival lands in 1275ms, with nothing tapped
```

It resets the project to sealed when it finishes, so it is safe to run before
the demo. On the phone, the `proof` tab does the same thing visibly: it asks
for every sealed card and prints the raw response.

**Setup is in `SUPABASE_SETUP.md`.** Two things in there are load-bearing and
both fail silently:

- `presence` has to be in the `supabase_realtime` publication
- `presence` needs `replica identity full`. Changes arrive as UPDATEs, and
  Realtime has to evaluate the security policy against the row before
  delivering it. With the default replica identity it only gets the primary
  key, cannot evaluate, and drops the event. Nothing errors. The other phone's
  arrival just never arrives

A free Supabase project also pauses after about a week idle, so open the
dashboard the day before the demo.

## Note for the team

The spec gives no grace for not being able to debug this. Every file is
commented with why it is shaped the way it is, and `gate.ts` is pure functions
with tests precisely so the one piece of real logic can be read and changed
without a phone in your hand. Start there.
