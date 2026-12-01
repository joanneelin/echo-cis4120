import React, { useState } from 'react';
import { View, Pressable, TextInput, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator } from 'react-native';
import { Type } from '../components/Type';
import { Icon, Padlock } from '../components/Icon';
import { Bottle } from '../components/Bottle';
import { Avatar } from '../components/Avatar';
import { T, GUT, ROLES } from '../theme';
import { formatDistance } from '../location/gate';
import type { OpenCapsule } from '../data/useNearbyOpen';

/** Taking the open slot on a capsule somebody else sealed here.
 *
 *  You can only reach this by being at the place, which is the same rule the
 *  capsule opens by. Your card goes in sealed, like theirs, and neither of you
 *  reads the other's until you are both back. */
export function TakeSlot({
  capsule, me, onCancel, onJoined, join,
}: {
  capsule: OpenCapsule;
  me: string;
  onCancel: () => void;
  onJoined: () => void;
  join: (id: string, body: string) => Promise<boolean>;
}) {
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: T.paper }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: GUT, paddingBottom: 40 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Pressable onPress={onCancel} hitSlop={10}><Icon name="back" size={20} /></Pressable>
          <Type role="display" style={{ marginLeft: 12, flex: 1 }}>Someone sealed one here</Type>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 20 }}>
          <Bottle width={54} fog={1} cork="in" contents />
          <View style={{ marginLeft: 14, flex: 1 }}>
            <Type role="label">{capsule.place}</Type>
            <Type role="meta" color="inkMuted">
              {formatDistance(capsule.distanceM)} from you · one slot still open
            </Type>
          </View>
          <Padlock width={20} shut />
        </View>

        <Type role="body" color="inkMuted" style={{ marginTop: 20 }}>
          They left a slot for whoever else was here. Put something in it and
          the capsule is yours too: neither of you reads the other's card until
          you are both standing here again.
        </Type>

        <Type role="meta" color="inkMuted" style={{ marginTop: 24, marginBottom: 8 }}>
          YOUR CARD, SEALED
        </Type>
        <View style={{ backgroundColor: T.surface, borderWidth: 1, borderColor: T.line, padding: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
            <Avatar name={me} width={24} />
            <Type role="label" style={{ marginLeft: 8 }}>{me}</Type>
          </View>
          <TextInput
            value={body}
            onChangeText={setBody}
            placeholder="what you would want to read standing here again"
            placeholderTextColor={T.line}
            multiline
            style={[ROLES.hand, { color: T.ink, minHeight: 90, textAlignVertical: 'top' }]}
          />
        </View>

        {error && <Type role="meta" color="wax" style={{ marginTop: 12 }}>{error}</Type>}

        <Pressable
          onPress={async () => {
            if (!body.trim() || busy) return;
            setBusy(true);
            setError(null);
            const ok = await join(capsule.id, body.trim());
            setBusy(false);
            if (ok) onJoined();
            else setError('That slot was taken, or the capsule is no longer open.');
          }}
          disabled={!body.trim() || busy}
          style={{
            marginTop: 24, paddingVertical: 15, alignItems: 'center',
            backgroundColor: body.trim() && !busy ? T.wax : T.line,
          }}
        >
          {busy ? <ActivityIndicator color={T.surface} /> : <Type role="label" color="surface">Take the slot</Type>}
        </Pressable>
        <Type role="meta" color="inkMuted" style={{ textAlign: 'center', marginTop: 8 }}>
          You can only do this standing here
        </Type>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
