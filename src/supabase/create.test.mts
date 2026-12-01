// Exercises the two write paths the app added: sealing a new capsule, and
// adding a layer to an existing one. Cleans up what it can.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const env = Object.fromEntries(
  readFileSync(new URL('../../.env', import.meta.url), 'utf8')
    .split('\n').filter((l) => l.trim() && !l.startsWith('#'))
    .map((l) => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1)]; }),
);
const c = createClient(env.EXPO_PUBLIC_SUPABASE_URL, env.EXPO_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
const { data: auth } = await c.auth.signInWithPassword({
  email: 'joanne@echo.test', password: env.EXPO_PUBLIC_DEMO_PASSWORD,
});
const uid = auth.user!.id;
let n = 0;
const ok = (m: string) => { n++; console.log('  ok  ' + m); };

// ------------------------------------------------------------ create a capsule
const id = `test_${Date.now().toString(36)}`;
{
  const cap = await c.from('capsules').insert({
    id, place: 'Test Spot', lat: 0, lng: 0, backstop: '2027-12-01', created_by: uid,
  });
  assert.ok(!cap.error, `capsule insert: ${cap.error?.message}`);
  ok('a signed in user can seal a new capsule');

  const mem = await c.from('capsule_members').insert({ capsule_id: id, user_id: uid });
  assert.ok(!mem.error, `member insert: ${mem.error?.message}`);
  ok('the creator can add themselves as a member');

  const card = await c.from('sealed_cards').insert({ capsule_id: id, author_id: uid, body: 'test card' });
  assert.ok(!card.error, `card insert: ${card.error?.message}`);
  ok('the creator can seal a card into it');

  await c.from('presence').insert({ capsule_id: id, user_id: uid, at_spot: false });
  const { data: open } = await c.rpc('capsule_is_open', { cid: id });
  assert.strictEqual(open, false, 'a new capsule must start sealed');
  ok('a new capsule starts sealed');
}

// -------------------------------------------- you cannot join someone else's
{
  const mia = createClient(env.EXPO_PUBLIC_SUPABASE_URL, env.EXPO_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  await mia.auth.signInWithPassword({ email: 'mia@echo.test', password: env.EXPO_PUBLIC_DEMO_PASSWORD });
  const { data: miaAuth } = await mia.auth.getUser();
  const sneak = await mia.from('capsule_members').insert({ capsule_id: id, user_id: miaAuth.user!.id });
  assert.ok(sneak.error, 'another account was able to join a capsule they did not create');
  ok('another account cannot join a capsule they did not create');
}

// ------------------------------------------------------------- add a layer
{
  await c.from('presence').upsert(
    { capsule_id: id, user_id: uid, at_spot: true }, { onConflict: 'capsule_id,user_id' },
  );

  const path = `${id}/${uid}/test.jpg`;
  const bytes = new Uint8Array([0xff, 0xd8, 0xff, 0xdb, 0x00, 0x43, 0x00, 0xff, 0xd9]); // tiny jpeg-ish
  const up = await c.storage.from('layers').upload(path, bytes, { contentType: 'image/jpeg' });
  assert.ok(!up.error, `storage upload: ${up.error?.message}`);
  ok('a photo uploads to the layers bucket');

  const signed = await c.storage.from('layers').createSignedUrl(path, 60);
  assert.ok(signed.data?.signedUrl, `signed url: ${signed.error?.message}`);
  ok('and comes back as a signed url');

  const ins = await c.from('layers').insert({ capsule_id: id, author_id: uid, note: 'test note', photo_path: path });
  assert.ok(!ins.error, `layer insert: ${ins.error?.message}`);
  ok('a layer row saves');

  const read = await c.from('layers').select('*').eq('capsule_id', id);
  assert.strictEqual(read.data?.length, 1, 'the layer should read back while open');
  ok('and reads back, so it survives a restart');

  await c.from('presence').upsert({ capsule_id: id, user_id: uid, at_spot: false }, { onConflict: 'capsule_id,user_id' });
  const sealed = await c.from('layers').select('*').eq('capsule_id', id);
  assert.strictEqual(sealed.data?.length, 0, 'layers should be withheld once resealed');
  ok('layers are withheld again once you walk away');

  await c.storage.from('layers').remove([path]);
}

// Clean up, so running this repeatedly does not litter the project.
{
  const del = await c.from('capsules').delete().eq('id', id);
  assert.ok(!del.error, `cleanup failed: ${del.error?.message}`);
  const { data: gone } = await c.from('capsules').select('id').eq('id', id);
  assert.strictEqual(gone?.length ?? 0, 0, 'the test capsule should be gone');
  ok('the creator can delete it again, so this test leaves nothing behind');
}

// Sweep any capsules left by earlier runs of this file.
await c.from('capsules').delete().like('id', 'test_%');

console.log(`\n${n} checks passed. Nothing left behind.\n`);
