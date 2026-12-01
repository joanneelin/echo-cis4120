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
    id, place: 'Test Spot', lat: 0, lng: 0, backstop: '2027-12-01',
    created_by: uid, open_slot: false,
  });
  assert.ok(!cap.error, `capsule insert: ${cap.error?.message}`);
  ok('a signed in user can seal a new capsule');

  // "Do not let anyone else seal here" has to survive the round trip: it was
  // collected on the create screen and silently discarded.
  const closed = await c.from('capsules').select('open_slot').eq('id', id).single();
  assert.ok(!closed.error, `open_slot missing: ${closed.error?.message}. Has migration-007 been run?`);
  assert.strictEqual(closed.data!.open_slot, false, 'a capsule sealed closed off must stay closed off');
  ok('closing the slot off is stored, not thrown away');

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

  // What the compose screen produces: positioned items, not a blob of text.
  const items = [
    { id: 'i0', kind: 'photo', x: 0.08, y: 0.06 },
    { id: 'i1', kind: 'text', x: 0.12, y: 0.52, text: 'came back. still cannot fit them in' },
    { id: 'i2', kind: 'sticker', x: 0.78, y: 0.18 },
  ];
  const ins = await c.from('layers').insert({
    capsule_id: id, author_id: uid, note: 'came back. still cannot fit them in',
    items, photo_path: path,
  });
  assert.ok(!ins.error, `layer insert: ${ins.error?.message}. Has migration-006 been run?`);
  ok('a layer saves with the positions of everything on it');

  const read = await c.from('layers').select('*').eq('capsule_id', id);
  assert.strictEqual(read.data?.length, 1, 'the layer should read back while open');
  ok('and reads back, so it survives a restart');

  const back = read.data![0].items as typeof items;
  assert.strictEqual(back.length, 3, 'all three items should come back');
  assert.strictEqual(back[1].text, 'came back. still cannot fit them in');
  assert.ok(Math.abs(back[2].x - 0.78) < 1e-9 && Math.abs(back[2].y - 0.18) < 1e-9,
    'positions must survive the round trip exactly, or a layer reflows on reload');
  ok('the positions survive the round trip, so the layout is what you arranged');

  await c.from('presence').upsert({ capsule_id: id, user_id: uid, at_spot: false }, { onConflict: 'capsule_id,user_id' });
  const sealed = await c.from('layers').select('*').eq('capsule_id', id);
  assert.strictEqual(sealed.data?.length, 0, 'layers should be withheld once resealed');
  ok('layers are withheld again once you walk away');

  // The sealing photo: one fixed path per capsule, readable by anyone on it
  // before the capsule opens, because it is what you line the retake up with.
  const origPath = `${id}/original.jpg`;
  const origUp = await c.storage.from('layers').upload(origPath, bytes, {
    contentType: 'image/jpeg', upsert: true,
  });
  assert.ok(!origUp.error, `original upload: ${origUp.error?.message}`);

  await c.from('presence').upsert({ capsule_id: id, user_id: uid, at_spot: false }, { onConflict: 'capsule_id,user_id' });
  const sealedOrig = await c.storage.from('layers').createSignedUrl(origPath, 60);
  assert.ok(sealedOrig.data?.signedUrl,
    'the sealing photo must be reachable while the capsule is still sealed');
  ok('the sealing photo is readable before the capsule opens, so the retake has something to line up against');

  await c.storage.from('layers').remove([path, origPath]);
}

// ------------------------------------------- taking a slot by being there
{
  // A capsule sealed by one account with a slot left open.
  const openId = `test_open_${Date.now().toString(36)}`;
  await c.from('capsules').insert({
    id: openId, place: 'Open Spot', lat: 41.5, lng: -124.5,
    backstop: '2027-12-01', created_by: uid, open_slot: true,
  });
  await c.from('capsule_members').insert({ capsule_id: openId, user_id: uid });
  await c.from('sealed_cards').insert({ capsule_id: openId, author_id: uid, body: 'mine' });

  const mia = createClient(env.EXPO_PUBLIC_SUPABASE_URL, env.EXPO_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const { data: miaAuth2 } = await mia.auth.signInWithPassword({
    email: 'mia@echo.test', password: env.EXPO_PUBLIC_DEMO_PASSWORD,
  });
  const miaId = miaAuth2.user!.id;

  // A slot left open for nobody is open to nobody. Standing somewhere proves
  // you were there and nothing else, so without a name a stranger could seal
  // a card in, read the other one when it opened, and keep the capsule shut
  // by never coming back.
  const unnamed = await mia.rpc('capsules_open_near', { p_lat: 41.5, p_lng: -124.5, p_radius_m: 200 });
  assert.ok(!unnamed.error, `open lookup: ${unnamed.error?.message}. Has migration-009 been run?`);
  assert.strictEqual((unnamed.data ?? []).filter((r: { id: string }) => r.id === openId).length, 0,
    'a slot left for nobody must not surface for anyone');
  ok('a slot left for nobody is open to nobody');

  const sneak = await mia.rpc('join_capsule', { cid: openId, body: 'uninvited' });
  assert.strictEqual(sneak.data, false, 'an unnamed slot must not be joinable');
  ok('and cannot be taken even by asking for it directly');

  // Left for her specifically from here on.
  await c.from('capsules').update({ slot_for: miaId }).eq('id', openId);

  // Not a member, so it is invisible through the ordinary read.
  const unseen = await mia.from('capsules').select('id').eq('id', openId);
  assert.strictEqual(unseen.data?.length ?? 0, 0, 'a non-member must not read the capsule directly');
  ok('a capsule you are not on is not readable');

  // Standing somewhere else, it does not show up.
  const far = await mia.rpc('capsules_open_near', { p_lat: 40.0, p_lng: -120.0, p_radius_m: 200 });
  assert.ok(!far.error, `open lookup: ${far.error?.message}. Has migration-008 been run?`);
  assert.strictEqual((far.data ?? []).filter((r: { id: string }) => r.id === openId).length, 0);
  ok('an open capsule does not surface from somewhere else');

  // Standing on it, it does.
  const near = await mia.rpc('capsules_open_near', { p_lat: 41.5, p_lng: -124.5, p_radius_m: 200 });
  assert.ok((near.data ?? []).some((r: { id: string }) => r.id === openId), 'should surface at the spot');
  ok('standing at the place surfaces the capsule with the open slot');

  // Taking it.
  const joined = await mia.rpc('join_capsule', { cid: openId, body: 'hers' });
  assert.strictEqual(joined.data, true, `join failed: ${joined.error?.message}`);
  ok('the slot can be taken by being there');

  const again = await mia.rpc('join_capsule', { cid: openId, body: 'twice' });
  assert.strictEqual(again.data, false, 'a slot must only be taken once');
  ok('and only once: the second attempt is refused');

  const members = await mia.from('capsule_members').select('user_id').eq('capsule_id', openId);
  assert.strictEqual(members.data?.length, 2, 'both people should be on it now');
  ok('both people are on the capsule');

  // And it now needs both of them, so one person alone no longer opens it.
  const openNow = await mia.rpc('capsule_is_open', { cid: openId });
  assert.strictEqual(openNow.data, false, 'with two members, one being there is not enough');
  ok('with two on it, one person at the spot no longer opens it');

  await c.from('capsules').delete().eq('id', openId);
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
