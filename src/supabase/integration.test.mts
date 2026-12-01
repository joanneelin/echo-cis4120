// Integration test against the real Supabase project. Needs .env filled in.
//   npm run test:db
//
// Checks the sealed-cards policy actually withholds rows, by asking for them
// as a signed-in user rather than trusting the app.
//
// Leaves the project as it found it: both presence rows back to false.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const env = Object.fromEntries(
  readFileSync(new URL('../../.env', import.meta.url), 'utf8')
    .split('\n')
    .filter((l) => l.trim() && !l.startsWith('#'))
    .map((l) => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1)]; }),
);

const URL_ = env.EXPO_PUBLIC_SUPABASE_URL;
const KEY = env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const PW = env.EXPO_PUBLIC_DEMO_PASSWORD;
assert.ok(URL_ && KEY && PW, '.env is missing one of URL / ANON_KEY / DEMO_PASSWORD');

const CAPSULE = 'prairie';
const client = () => createClient(URL_, KEY, { auth: { persistSession: false } });

async function as(email: string) {
  const c = client();
  const { data, error } = await c.auth.signInWithPassword({ email, password: PW });
  assert.ok(!error, `sign in as ${email} failed: ${error?.message}`);
  return { c, uid: data.user!.id };
}

async function setAtSpot(email: string, atSpot: boolean) {
  const { c, uid } = await as(email);
  const { error } = await c.from('presence').upsert(
    { capsule_id: CAPSULE, user_id: uid, at_spot: atSpot, updated_at: new Date().toISOString() },
    { onConflict: 'capsule_id,user_id' },
  );
  assert.ok(!error, `presence write for ${email} failed: ${error?.message}`);
}

let n = 0;
const ok = (name: string) => { n++; console.log('  ok  ' + name); };

console.log('\nagainst ' + URL_ + '\n');

// Start from a known state.
await setAtSpot('joanne@echo.test', false);
await setAtSpot('mia@echo.test', false);

{
  const { c } = await as('joanne@echo.test');
  ok('both accounts can sign in with the publishable key');

  const { data: open } = await c.rpc('capsule_is_open', { cid: CAPSULE });
  assert.strictEqual(open, false, 'must be sealed with nobody at the spot');
  ok('capsule_is_open is false while nobody is at the spot');

  const { data: cards, error } = await c.from('sealed_cards').select('*').eq('capsule_id', CAPSULE);
  assert.ok(!error, error?.message);
  assert.strictEqual(cards!.length, 1, `sealed: expected only my own card, got ${cards!.length}`);
  ok('sealed: the response contains one card, mine, and not the other');
}

// The rule is per person: the other account standing there does nothing for me.
await setAtSpot('mia@echo.test', true);
{
  const { c } = await as('joanne@echo.test');
  const { data: open } = await c.rpc('capsule_is_open', { cid: CAPSULE });
  assert.strictEqual(open, false, 'someone else being there must not open it for me');
  const { data: cards } = await c.from('sealed_cards').select('*').eq('capsule_id', CAPSULE);
  assert.strictEqual(cards!.length, 1, 'and must not release the other card');
  ok('the other account arriving does not open it for me');
}
await setAtSpot('mia@echo.test', false);

// A client still cannot speak for anyone but itself.
{
  const { c } = await as('joanne@echo.test');
  const mia = await as('mia@echo.test');
  const { error } = await c.from('presence').upsert(
    { capsule_id: CAPSULE, user_id: mia.uid, at_spot: true },
    { onConflict: 'capsule_id,user_id' },
  );
  assert.ok(error, 'one account was able to write the other\'s presence row');
  ok('one client cannot write another account\'s presence row');
}

// Arriving opens it.
await setAtSpot('joanne@echo.test', true);
{
  const { c } = await as('joanne@echo.test');
  const { data: open } = await c.rpc('capsule_is_open', { cid: CAPSULE });
  assert.strictEqual(open, true, 'standing at the spot should open it');
  ok('capsule_is_open flips to true once I am at the spot');

  const { data: cards } = await c.from('sealed_cards').select('*').eq('capsule_id', CAPSULE);
  assert.strictEqual(cards!.length, 2, `open: expected both cards, got ${cards!.length}`);
  ok('open: the other card is now in the response');

  const { error: layerErr } = await c.from('layers').select('id').eq('capsule_id', CAPSULE);
  assert.ok(!layerErr, `layers table unreadable: ${layerErr?.message}. Has migration-002 been run?`);
  ok('layers are readable once the capsule is open');
}

// Walking away reseals it.
await setAtSpot('joanne@echo.test', false);
{
  const { c } = await as('joanne@echo.test');
  const { data: cards } = await c.from('sealed_cards').select('*').eq('capsule_id', CAPSULE);
  assert.strictEqual(cards!.length, 1, 'leaving the spot must reseal it');
  ok('walking away reseals it, and the card stops being delivered');
}

console.log(`\n${n} checks passed. Project left sealed.\n`);
