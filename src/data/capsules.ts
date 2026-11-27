import { Coord } from '../location/gate';

// Hardcoded, and the spec allows it: a person using the app cannot tell these
// three capsules were not authored in it. Copy mirrors echo-content-sheet.md.
// Place names are still Joanne's to confirm.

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

/** The one the demo opens. */
export const DEMO_CAPSULE = CAPSULES[0];

// What is sealed inside it, revealed only after the retake.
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
  step1: 'Within 1 km',
  step1pay: 'You see it is there',
  step2: 'Both of you at the spot',
  step2pay: 'The glass clears',
  step3: 'Retake the photo',
  step3pay: 'The lock opens',
  retake: 'Line it up with the old one',
  notHereYet: `${THEM} is not here yet`,
  onWay: `${THEM} is on her way, 2 km out`,
  tellThem: `Tell ${THEM} you are here`,
  told: `Told ${THEM} you are standing here`,
};
