import { useCallback, useState } from 'react';

/** Requirement 4's seam, built the same way as the position source so the two
 *  read alike.
 *
 *  Right now this is the local implementation: the other person's arrival is
 *  triggered from the dev bar. The Supabase implementation replaces the body of
 *  this hook with a Realtime subscription on the capsule's presence rows and
 *  nothing above it changes. It needs a Supabase project URL and anon key,
 *  which is the one thing still blocked on Joanne.
 *
 *  See src/supabase/README.md for the table and the row-level security policy
 *  that requirement 4's second half depends on. */
export type Presence = {
  youHere: boolean;
  themHere: boolean;
  told: boolean;
  arrive: () => void;       // you reach the spot
  leave: () => void;
  tellThem: () => void;     // the nudge on frame 04
  themArrive: () => void;   // stands in for the other phone writing its row
};

export function usePresence(_capsuleId: string): Presence {
  const [youHere, setYouHere] = useState(false);
  const [themHere, setThemHere] = useState(false);
  const [told, setTold] = useState(false);

  return {
    youHere,
    themHere,
    told,
    arrive: useCallback(() => setYouHere(true), []),
    leave: useCallback(() => { setYouHere(false); setThemHere(false); setTold(false); }, []),
    tellThem: useCallback(() => setTold(true), []),
    themArrive: useCallback(() => setThemHere(true), []),
  };
}
