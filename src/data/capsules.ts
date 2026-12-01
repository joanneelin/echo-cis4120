import { Coord } from '../location/gate';

// The three seeded capsules and all the copy they display. Hardcoded: there is
// no authoring flow yet, and nothing in the app depends on where these came
// from.

export const YOU = 'Joanne';
export const THEM = 'Mia';

export type CapsuleState = 'sealed' | 'inReach' | 'opened';

export type Capsule = {
  id: string;
  place: string;
  short: string;
  coord: Coord;
  taken: string;
  backstop: string;
  state: CapsuleState;
  note?: string;
  openSlot?: boolean;
};

export const CAPSULES: Capsule[] = [
  {
    id: 'prairie',
    place: 'Prairie Creek Redwoods, CA',
    short: 'Prairie Creek',
    coord: { lat: 41.3800, lng: -124.0200 },
    taken: '23 May 2026',
    backstop: 'opens anyway 23 May 2027',
    state: 'inReach',
  },
  {
    id: 'alameda',
    place: 'Alameda, CA',
    short: 'Alameda',
    coord: { lat: 37.7652, lng: -122.2416 },
    taken: '2 Jun 2026',
    backstop: 'opens anyway 2 Jun 2027',
    state: 'sealed',
    note: 'one slot still open',
    openSlot: true,
  },
  {
    id: 'landsend',
    place: 'Lands End, San Francisco',
    short: 'Lands End',
    coord: { lat: 37.7799, lng: -122.5055 },
    taken: '17 May 2026',
    backstop: '',
    state: 'opened',
    note: `opened 17 May 2026 with ${THEM}`,
  },
];

/** The capsule the app opens by default. */
export const DEMO_CAPSULE = CAPSULES[0];

/** The capsule these belong to. Anything else shows only what was put in it. */
export const SEEDED_CONTENT_FOR = 'prairie';

// What is sealed inside the seeded capsule, revealed only after the retake.
export const CONTENTS = {
  title: "The ones we couldn't fit in frame",
  hand: [
    "you can't see the top of either tree in this",
    'we stood here like ten minutes trying to get the whole thing',
    'it rained the entire drive up',
  ],
  newLayer: "came back. still can't fit them in",
  openedOn: 'Opened 11 Nov 2026, 172 days later',
  private: [
    {
      from: YOU,
      sealed: 'sealed in May',
      text: 'I kept thinking about how long these have been standing here and how we got twenty minutes',
    },
    {
      from: THEM,
      sealed: 'sealed in May',
      text: "i'd do the four hour drive again tomorrow",
    },
  ],
};

export const COPY = {
  emptyCanvas: 'Drag anything here',
  sealTarget: 'Pull it into the bottle',
  sealMid: 'Keep pinching',
  lock: 'Snap the lock shut',
  sealed: 'Sealed. It stays here until you both come back',
  sealedSolo: 'Sealed. It stays here until you come back',
  step1: 'Within 1 km',
  step1pay: 'You see it is there',
  step2: 'Both of you at the spot',
  step2pay: 'The glass clears',
  step3: 'Retake the photo',
  step3pay: 'The lock opens',
  retake: 'Line it up with the old one',
  slotOpen: 'Just yours, and one slot still open',
  slotClosed: 'Just yours. Closed off',
  themHere: (them: string) => `${them} is here`,
  themWaiting: (them: string) => `${them} is already there, waiting`,
  alsoSealed: (them: string) => `${them} sealed a card in here too`,
};
