import type { Session } from '@supabase/supabase-js';
import { supabase } from './client';

/** Seals a new capsule where you are standing: the capsule row, your
 *  membership, your presence row and the card that stays sealed. */
export async function createCapsule(
  session: Session | null,
  input: {
    place: string; note: string; photoUri: string | null; openSlot: boolean;
    /** Who the open slot is for. A slot with nobody named is open to nobody,
     *  because standing somewhere proves you were there and nothing else. */
    slotFor: string | null;
    coord: { lat: number; lng: number };
  },
): Promise<boolean> {
  if (!supabase || !session) return false;
  const uid = session.user.id;
  const id = `c_${Date.now().toString(36)}`;

  // A year out, matching the backstop the other capsules use.
  const backstop = new Date();
  backstop.setFullYear(backstop.getFullYear() + 1);

  const cap = await supabase.from('capsules').insert({
    id,
    place: input.place,
    lat: input.coord.lat,
    lng: input.coord.lng,
    backstop: backstop.toISOString().slice(0, 10),
    created_by: uid,
    open_slot: input.openSlot && Boolean(input.slotFor),
    slot_for: input.openSlot ? input.slotFor : null,
  });
  if (cap.error) { console.warn('capsule insert:', cap.error.message); return false; }

  const mem = await supabase.from('capsule_members').insert({ capsule_id: id, user_id: uid });
  if (mem.error) { console.warn('member insert:', mem.error.message); return false; }

  await supabase.from('presence').insert({ capsule_id: id, user_id: uid, at_spot: false });

  const card = await supabase.from('sealed_cards').insert({
    capsule_id: id, author_id: uid, body: input.note,
  });
  if (card.error) { console.warn('card insert:', card.error.message); return false; }

  if (input.photoUri) {
    try {
      const res = await fetch(input.photoUri);
      const bytes = await res.arrayBuffer();
      // One fixed path per capsule: this is the photo the retake lines up
      // against, and anyone opening the capsule has to be able to find it
      // without knowing who sealed it.
      await supabase.storage
        .from('layers')
        .upload(`${id}/original.jpg`, bytes, { contentType: 'image/jpeg', upsert: true });
    } catch (e) {
      console.warn('photo upload:', (e as Error).message);
    }
  }

  return true;
}
