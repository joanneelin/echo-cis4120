import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../supabase/client';

export type Person = { id: string; label: string };

/** People you could leave a slot for.
 *
 *  A prototype stand-in for contacts: the other accounts on the project. Real
 *  Echo would name people you actually know, which is a sign-up and friends
 *  story this does not have. */
export function usePeople(session: Session | null): Person[] {
  const [people, setPeople] = useState<Person[]>([]);

  useEffect(() => {
    if (!supabase || !session) { setPeople([]); return; }
    let cancelled = false;
    supabase.rpc('list_people').then(({ data, error }) => {
      if (cancelled) return;
      if (error) { console.warn('people:', error.message); return; }
      setPeople((data ?? []).map((r: { id: string; email: string }) => ({
        id: r.id,
        // joanne@echo.test reads as Joanne. Good enough for two accounts.
        label: r.email.split('@')[0].replace(/^./, (ch) => ch.toUpperCase()),
      })));
    });
    return () => { cancelled = true; };
  }, [session]);

  return people;
}
