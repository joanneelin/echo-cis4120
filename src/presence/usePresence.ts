import { useCallback, useEffect, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../supabase/client';

/** Whether you are at the spot for a given capsule.
 *
 *  Presence is written to Postgres when a backend is configured, because the
 *  unlock rule is evaluated there and not here. It is read back after each
 *  write rather than subscribed to: a capsule opens on your own arrival, so
 *  there is no second client whose changes we would need to hear about. */
export type Presence = {
  youHere: boolean;
  told: boolean;
  backend: 'supabase' | 'local';
  pending: boolean;
  /** Driven by the proximity gate, not by a tap. */
  setAtSpot: (atSpot: boolean) => void;
  tellThem: () => void;
};

export function usePresence(capsuleId: string, session: Session | null): Presence {
  const [youHere, setYouHere] = useState(false);
  const [told, setTold] = useState(false);
  const [pending, setPending] = useState(false);

  const live = Boolean(supabase && session);
  const myId = session?.user?.id ?? null;
  const lastWritten = useRef<boolean | null>(null);

  // Read the current row once on sign-in, so arriving, backgrounding the app
  // and coming back does not silently forget that you are here.
  useEffect(() => {
    if (!live || !supabase || !myId) { lastWritten.current = null; return; }
    let cancelled = false;
    supabase
      .from('presence')
      .select('at_spot')
      .eq('capsule_id', capsuleId)
      .eq('user_id', myId)
      .maybeSingle()
      .then(({ data }) => {
        if (cancelled || !data) return;
        setYouHere(Boolean(data.at_spot));
        lastWritten.current = Boolean(data.at_spot);
      });
    return () => { cancelled = true; };
  }, [live, myId, capsuleId]);

  const setAtSpot = useCallback(
    (atSpot: boolean) => {
      if (!live || !supabase || !myId) {
        setYouHere(atSpot);
        if (!atSpot) setTold(false);
        return;
      }
      if (lastWritten.current === atSpot) return;
      lastWritten.current = atSpot;
      setPending(true);
      supabase
        .from('presence')
        .upsert(
          { capsule_id: capsuleId, user_id: myId, at_spot: atSpot, updated_at: new Date().toISOString() },
          { onConflict: 'capsule_id,user_id' },
        )
        .then(({ error }) => {
          setPending(false);
          if (error) {
            lastWritten.current = null;
            console.warn('presence write failed:', error.message);
            return;
          }
          setYouHere(atSpot);
          if (!atSpot) setTold(false);
        });
    },
    [live, myId, capsuleId],
  );

  return {
    youHere,
    told,
    backend: live ? 'supabase' : 'local',
    pending,
    setAtSpot,
    tellThem: useCallback(() => setTold(true), []),
  };
}
