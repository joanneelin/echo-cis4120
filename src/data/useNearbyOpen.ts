import { useCallback, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../supabase/client';
import { Coord } from '../location/gate';

export type OpenCapsule = {
  id: string;
  place: string;
  lat: number;
  lng: number;
  distanceM: number;
};

/** Capsules near you that were sealed with a slot still open, and that you
 *  are not already on.
 *
 *  The database answers this, not the app: you cannot read a capsule you are
 *  not a member of, so asking "what is open around here" has to be a question
 *  the database is willing to answer on its own terms. */
export function useNearbyOpen(session: Session | null, position: Coord, radiusM = 200) {
  const [capsules, setCapsules] = useState<OpenCapsule[]>([]);

  const refresh = useCallback(async () => {
    if (!supabase || !session) { setCapsules([]); return; }
    const { data, error } = await supabase.rpc('capsules_open_near', {
      p_lat: position.lat, p_lng: position.lng, p_radius_m: radiusM,
    });
    if (error) { console.warn('open capsules lookup:', error.message); return; }
    setCapsules((data ?? []).map((r: Record<string, unknown>) => ({
      id: r.id as string,
      place: r.place as string,
      lat: r.lat as number,
      lng: r.lng as number,
      distanceM: r.distance_m as number,
    })));
  }, [session, position.lat, position.lng, radiusM]);

  useEffect(() => { void refresh(); }, [refresh]);

  const join = useCallback(async (capsuleId: string, body: string) => {
    if (!supabase || !session) return false;
    const { data, error } = await supabase.rpc('join_capsule', { cid: capsuleId, body });
    if (error) { console.warn('join:', error.message); return false; }
    await refresh();
    return Boolean(data);
  }, [session, refresh]);

  return { capsules, refresh, join };
}
