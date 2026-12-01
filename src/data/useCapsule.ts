import { useCallback, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../supabase/client';
import type { Item } from '../components/CanvasItem';

/** A capsule's contents as they actually are right now, rather than as they
 *  were seeded. Everything added on a return visit lands here and comes back
 *  after a restart. */
export type Layer = {
  id: string;
  note: string | null;
  items: Item[];
  photoPath: string | null;
  photoUrl: string | null;
  createdAt: string;
  mine: boolean;
};

export type Card = { id: string; authorId: string; body: string; mine: boolean; createdAt: string };

export type CapsuleState = {
  isOpen: boolean;
  /** The photo this capsule was sealed with. What the retake overlays. */
  originalUrl: string | null;
  cards: Card[];
  layers: Layer[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  addLayer: (input: { items: Item[]; photoUri: string | null }) => Promise<boolean>;
};

export function useCapsule(capsuleId: string, session: Session | null, atSpot: boolean): CapsuleState {
  const [isOpen, setIsOpen] = useState(false);
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [cards, setCards] = useState<Card[]>([]);
  const [layers, setLayers] = useState<Layer[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const myId = session?.user?.id ?? null;
  const live = Boolean(supabase && session);

  const refresh = useCallback(async () => {
    if (!live || !supabase || !myId) return;
    setLoading(true);
    setError(null);

    // The sealing photo is not gated: it is the thing you are standing there
    // trying to reproduce, so you need to see it before the capsule opens.
    const orig = await supabase.storage.from('layers').createSignedUrl(`${capsuleId}/original.jpg`, 3600);
    setOriginalUrl(orig.data?.signedUrl ?? null);

    const openRes = await supabase.rpc('capsule_is_open', { cid: capsuleId });
    const open = Boolean(openRes.data);
    setIsOpen(open);

    // Both of these are gated by policy, so a sealed capsule simply returns
    // less. The app does not filter anything.
    const cardRes = await supabase
      .from('sealed_cards')
      .select('id, author_id, body, created_at')
      .eq('capsule_id', capsuleId);
    const layerRes = await supabase
      .from('layers')
      .select('id, note, items, photo_path, created_at, author_id')
      .eq('capsule_id', capsuleId)
      .order('created_at', { ascending: true });

    if (cardRes.error) setError(cardRes.error.message);

    setCards((cardRes.data ?? []).map((r) => ({
      id: r.id, authorId: r.author_id, body: r.body,
      mine: r.author_id === myId, createdAt: r.created_at,
    })));

    // The bucket is private, so each photo needs a short-lived signed URL.
    const rows = layerRes.data ?? [];
    const sign = async (path: string) =>
      (await supabase!.storage.from('layers').createSignedUrl(path, 3600)).data?.signedUrl ?? null;

    const signed = await Promise.all(rows.map(async (r) => {
      let url: string | null = null;
      if (r.photo_path) url = await sign(r.photo_path);

      // A photo item stores the path it was uploaded to, not a signed URL:
      // signed URLs expire, so they are minted on read rather than saved.
      const items = await Promise.all(((r.items ?? []) as Item[]).map(async (it) =>
        it.kind === 'photo' && it.uri ? { ...it, uri: (await sign(it.uri)) ?? undefined } : it));

      return {
        id: r.id,
        note: r.note,
        items,
        photoPath: r.photo_path,
        photoUrl: url,
        createdAt: r.created_at,
        mine: r.author_id === myId,
      };
    }));
    setLayers(signed);
    setLoading(false);
  }, [live, myId, capsuleId]);

  // Re-read whenever arriving or leaving changes what we are allowed to see.
  useEffect(() => { void refresh(); }, [refresh, atSpot]);

  const addLayer = useCallback(
    async ({ items, photoUri }: { items: Item[]; photoUri: string | null }) => {
      if (!live || !supabase || !myId) return false;
      setError(null);
      let photoPath: string | null = null;

      if (photoUri) {
        try {
          const res = await fetch(photoUri);
          const bytes = await res.arrayBuffer();
          photoPath = `${capsuleId}/${myId}/${Date.now()}.jpg`;
          const up = await supabase.storage
            .from('layers')
            .upload(photoPath, bytes, { contentType: 'image/jpeg', upsert: false });
          if (up.error) {
            setError(`photo upload failed: ${up.error.message}`);
            photoPath = null;
          }
        } catch (e) {
          setError(`photo read failed: ${(e as Error).message}`);
        }
      }

      // Each photo on the canvas is a local file until it is uploaded. The
      // item keeps the storage path afterwards, so the layer still has its
      // pictures on another device and after a restart.
      const stored = await Promise.all(items.map(async (it) => {
        if (it.kind !== 'photo' || !it.uri || !/^(file|blob|data|content):/.test(it.uri)) return it;
        const path = `${capsuleId}/${myId}/${Date.now()}-${it.id}.jpg`;
        try {
          const res = await fetch(it.uri);
          const bytes = await res.arrayBuffer();
          const up = await supabase!.storage
            .from('layers')
            .upload(path, bytes, { contentType: 'image/jpeg', upsert: true });
          if (up.error) { setError(`photo upload failed: ${up.error.message}`); return it; }
          return { ...it, uri: path };
        } catch (e) {
          setError(`photo read failed: ${(e as Error).message}`);
          return it;
        }
      }));

      // note is the text items joined up: a plain-text summary alongside the
      // positioned version, so a layer still reads as something without the
      // canvas to lay it out on.
      const note = stored.filter((i) => i.kind === 'text' && i.text?.trim())
        .map((i) => i.text!.trim()).join('\n');

      const ins = await supabase.from('layers').insert({
        capsule_id: capsuleId,
        author_id: myId,
        note: note || null,
        items: stored,
        photo_path: photoPath,
      });
      if (ins.error) { setError(ins.error.message); return false; }

      await refresh();
      return true;
    },
    [live, myId, capsuleId, refresh],
  );

  return { isOpen, originalUrl, cards, layers, loading, error, refresh, addLayer };
}
