import React, { useCallback, useState } from 'react';
import { View, ScrollView, Pressable, ActivityIndicator } from 'react-native';
import type { Session } from '@supabase/supabase-js';
import { Type, s } from '../components/Type';
import { Padlock } from '../components/Icon';
import { T, GUT } from '../theme';
import { supabase } from '../supabase/client';
import { DEMO_CAPSULE, CONTENTS } from '../data/capsules';

/** Requirement 4 asks us to show the private messages are withheld at the
 *  network layer and not merely hidden on screen. This screen asks the database
 *  for every sealed card on the capsule and prints exactly what came back.
 *
 *  Sealed, this returns one row: your own card, because you wrote it. The other
 *  person's card is not in the response at all. Once both people are at the
 *  spot it returns two. Nothing in the app decides that; the policy in
 *  schema.sql does, which is why this is worth showing rather than describing. */
export function SealProof({ session }: { session: Session | null }) {
  const [rows, setRows] = useState<Record<string, unknown>[] | null>(null);
  const [isOpen, setIsOpen] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = useCallback(async () => {
    if (!supabase) return setError('No Supabase project configured. See SUPABASE_SETUP.md');
    if (!session) return setError('Sign in first, from the strip at the bottom');
    setBusy(true);
    setError(null);
    const cards = await supabase.from('sealed_cards').select('*').eq('capsule_id', DEMO_CAPSULE.id);
    const open = await supabase.rpc('capsule_is_open', { cid: DEMO_CAPSULE.id });
    setBusy(false);
    if (cards.error) return setError(cards.error.message);
    setRows(cards.data ?? []);
    setIsOpen(open.error ? null : Boolean(open.data));
  }, [session]);

  const expected = CONTENTS.private.length;

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ padding: GUT, paddingBottom: 40 }}>
      <Type role="display">What the network returned</Type>
      <Type role="body" color="inkMuted" style={{ marginTop: 8 }}>
        There are {expected} sealed cards on this capsule. Ask for all of them
        while it is still sealed and the response contains only your own.
      </Type>

      <Pressable
        onPress={run}
        disabled={busy}
        style={{ marginTop: 18, paddingVertical: 14, backgroundColor: busy ? T.waxPress : T.wax, alignItems: 'center' }}
      >
        {busy ? <ActivityIndicator color={T.surface} /> : <Type role="label" color="surface">Ask the database</Type>}
      </Pressable>

      {error && (
        <View style={{ marginTop: 16, padding: 14, backgroundColor: T.sand, borderWidth: 1, borderColor: T.line }}>
          <Type role="meta" color="wax">{error}</Type>
        </View>
      )}

      {rows && (
        <>
          <View style={{ marginTop: 22, flexDirection: 'row', alignItems: 'center' }}>
            <Padlock width={22} shut={!isOpen} color={isOpen ? 'glassEdge' : 'wax'} />
            <View style={{ marginLeft: 10 }}>
              <Type role="label" color={isOpen ? 'glassEdge' : 'wax'}>
                {isOpen ? 'capsule_is_open: true' : 'capsule_is_open: false'}
              </Type>
              <Type role="meta" color="inkMuted">
                {rows.length} of {expected} cards came back
                {rows.length < expected ? ', the rest never left the database' : ''}
              </Type>
            </View>
          </View>

          <View style={{ marginTop: 14, padding: 14, backgroundColor: T.ink }}>
            <Type role="num" color="glassFog" style={{ fontFamily: undefined, lineHeight: 18 }}>
              {JSON.stringify(rows, null, 2)}
            </Type>
          </View>

          <Type role="meta" color="inkMuted" style={{ marginTop: 12 }}>
            To make it return both, get both phones to the spot, or flip the rows
            by hand in the SQL editor. The app is not consulted either way.
          </Type>
        </>
      )}
    </ScrollView>
  );
}
