import { useCallback, useEffect, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../supabase/client';

/** Requirement 4. Two people at the spot at once, over the network.
 *
 *  Two implementations behind one shape, the same way the position source
 *  works. With no Supabase project configured it runs locally so the rest of
 *  the app is still demonstrable; with one, presence is real rows in Postgres
 *  and the other phone's arrival arrives over Realtime.
 *
 *  Note what is deliberately NOT here: a way to fake the other person. In
 *  Supabase mode the row-level security policy means this phone can only write
 *  its own presence row, so "Mia is here" cannot be produced from Joanne's
 *  phone at all. That is the rule working, not a missing feature. */
export type Presence = {
  youHere: boolean;
  themHere: boolean;
  told: boolean;
  backend: 'supabase' | 'local';
  /** Driven by the proximity gate, not by a button. */
  setAtSpot: (atSpot: boolean) => void;
  tellThem: () => void;
  /** Local mode only. In Supabase mode the second phone does this. */
  themArriveLocally: () => void;
};

export function usePresence(capsuleId: string, session: Session | null): Presence {
  const [youHere, setYouHere] = useState(false);
  const [themHere, setThemHere] = useState(false);
  const [told, setTold] = useState(false);

  const live = Boolean(supabase && session);
  const myId = session?.user?.id ?? null;
  const lastWritten = useRef<boolean | null>(null);

  // Read the current rows, then follow them. The filter keeps us to one
  // capsule, so a phone is not woken by traffic on capsules it is not at.
  useEffect(() => {
    if (!live || !supabase || !myId) return;
    let cancelled = false;

    const apply = (rows: { user_id: string; at_spot: boolean }[]) => {
      if (cancelled) return;
      setYouHere(rows.some((r) => r.user_id === myId && r.at_spot));
      setThemHere(rows.some((r) => r.user_id !== myId && r.at_spot));
    };

    supabase
      .from('presence')
      .select('user_id, at_spot')
      .eq('capsule_id', capsuleId)
      .then(({ data }) => apply(data ?? []));

    const channel = supabase
      .channel(`presence:${capsuleId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'presence', filter: `capsule_id=eq.${capsuleId}` },
        () => {
          // Re-read rather than patching from the payload: the row we get is
          // one row, and what the screen needs is the state of all of them.
          supabase!
            .from('presence')
            .select('user_id, at_spot')
            .eq('capsule_id', capsuleId)
            .then(({ data }) => apply(data ?? []));
        },
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase!.removeChannel(channel);
    };
  }, [live, myId, capsuleId]);

  /** Called by the gate, so arriving is not a tap. */
  const setAtSpot = useCallback(
    (atSpot: boolean) => {
      if (!live || !supabase || !myId) {
        setYouHere(atSpot);
        if (!atSpot) { setThemHere(false); setTold(false); }
        return;
      }
      if (lastWritten.current === atSpot) return;   // do not rewrite the same row
      lastWritten.current = atSpot;
      supabase
        .from('presence')
        .upsert(
          { capsule_id: capsuleId, user_id: myId, at_spot: atSpot, updated_at: new Date().toISOString() },
          { onConflict: 'capsule_id,user_id' },
        )
        .then(({ error }) => {
          if (error) {
            lastWritten.current = null;
            console.warn('presence write failed:', error.message);
          }
        });
    },
    [live, myId, capsuleId],
  );

  return {
    youHere,
    themHere,
    told,
    backend: live ? 'supabase' : 'local',
    setAtSpot,
    tellThem: useCallback(() => setTold(true), []),
    themArriveLocally: useCallback(() => { if (!live) setThemHere(true); }, [live]),
  };
}
