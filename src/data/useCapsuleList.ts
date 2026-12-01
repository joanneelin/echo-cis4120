import { useCallback, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../supabase/client';
import { CAPSULES, Capsule, CapsuleState } from './capsules';

/** Every capsule you are a member of, newest last.
 *
 *  Reads from the database so a capsule sealed through the create flow turns
 *  up on the home screen afterwards. Falls back to the seeded list when there
 *  is no backend, so the screen is never empty. */
export function useCapsuleList(session: Session | null, atSpot: boolean) {
  const [capsules, setCapsules] = useState<Capsule[]>(CAPSULES);
  const [loading, setLoading] = useState(false);

  const live = Boolean(supabase && session);

  const refresh = useCallback(async () => {
    if (!live || !supabase) { setCapsules(CAPSULES); return; }
    setLoading(true);
    const { data, error } = await supabase
      .from('capsules')
      .select('id, place, lat, lng, backstop, open_slot')
      .order('backstop', { ascending: true });
    setLoading(false);
    if (error || !data?.length) return;   // keep the seeded list rather than blanking

    // The three seeded capsules carry copy the database does not: how they are
    // described on the list, and which one is already opened. Merge by id.
    const seeded = new Map(CAPSULES.map((c) => [c.id, c]));
    setCapsules(
      data.map((r): Capsule => {
        const s = seeded.get(r.id);
        return {
          id: r.id,
          place: r.place,
          short: s?.short ?? r.place.split(',')[0],
          coord: { lat: r.lat, lng: r.lng },
          taken: s?.taken ?? '',
          backstop: s?.backstop ?? `opens anyway ${r.backstop}`,
          state: (s?.state ?? 'sealed') as CapsuleState,
          note: s?.note ?? (r.open_slot ? 'one slot still open' : undefined),
          openSlot: r.open_slot ?? false,
        };
      }),
    );
  }, [live]);

  useEffect(() => { void refresh(); }, [refresh, atSpot]);

  return { capsules, loading, refresh };
}
