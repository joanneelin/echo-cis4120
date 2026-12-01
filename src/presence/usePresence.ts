import { useCallback, useEffect, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../supabase/client';

/** Who is at the spot right now, for a given capsule.
 *
 *  A capsule opens when everyone on it is there. On one device that works
 *  because the other person arrived first, which is an ordinary thing to be
 *  true: their presence row is already set, and yours is the last one.
 *
 *  Presence is written to Postgres, because the unlock rule is evaluated
 *  there and not here. It is read back after each write rather than
 *  subscribed to: nobody's state changes during a session except your own. */
export type Presence = {
  youHere: boolean;
  themHere: boolean;
  everyoneHere: boolean;
  /** Nobody else is on this capsule. A screen that talks about "them" has to
   *  know this, or a capsule you sealed alone claims someone else is in it. */
  solo: boolean;
  backend: 'supabase' | 'local';
  pending: boolean;
  /** Driven by the proximity gate, not by a tap. */
  setAtSpot: (atSpot: boolean) => void;
};

export function usePresence(capsuleId: string, session: Session | null): Presence {
  const [youHere, setYouHere] = useState(false);
  const [themHere, setThemHere] = useState(false);
  const [solo, setSolo] = useState(true);
  const [pending, setPending] = useState(false);

  const live = Boolean(supabase && session);
  const myId = session?.user?.id ?? null;
  const lastWritten = useRef<boolean | null>(null);

  const read = useCallback(async () => {
    if (!supabase || !myId) return;
    const { data } = await supabase
      .from('presence')
      .select('user_id, at_spot')
      .eq('capsule_id', capsuleId);
    const rows = data ?? [];
    const others = rows.filter((r) => r.user_id !== myId);
    setYouHere(rows.some((r) => r.user_id === myId && r.at_spot));
    setSolo(others.length === 0);
    // Everyone else, not just someone else: a capsule with three people needs
    // all three.
    setThemHere(others.length > 0 && others.every((r) => r.at_spot));
    lastWritten.current = rows.find((r) => r.user_id === myId)?.at_spot ?? null;
  }, [myId, capsuleId]);

  useEffect(() => {
    if (!live) { lastWritten.current = null; return; }
    void read();
  }, [live, read]);

  const setAtSpot = useCallback(
    (atSpot: boolean) => {
      if (!live || !supabase || !myId) {
        setYouHere(atSpot);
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
          void read();
        });
    },
    [live, myId, capsuleId, read],
  );

  return {
    youHere,
    themHere,
    solo,
    // A capsule you sealed alone has nobody else to wait for.
    everyoneHere: youHere && (solo || themHere),
    backend: live ? 'supabase' : 'local',
    pending,
    setAtSpot,
  };
}
