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

// The demo state: Mia got to the spot first, you have not arrived yet.
// The test leaves the project in exactly this state.
await setAtSpot('mia@echo.test', true);
await setAtSpot('joanne@echo.test', false);

{
  const { c } = await as('joanne@echo.test');
  ok('both accounts can sign in with the publishable key');

  const { data: open } = await c.rpc('capsule_is_open', { cid: CAPSULE });
  assert.strictEqual(open, false, 'one person at the spot must not open it');
  ok('one person there is not enough, even though she is already waiting');

  const { data: cards, error } = await c.from('sealed_cards').select('*').eq('capsule_id', CAPSULE);
  assert.ok(!error, error?.message);
  assert.strictEqual(cards!.length, 1, `sealed: expected only my own card, got ${cards!.length}`);
  ok('sealed: the response contains one card, mine, and not hers');

  const { data: pres } = await c.from('presence').select('user_id, at_spot').eq('capsule_id', CAPSULE);
  assert.strictEqual(pres!.length, 2, 'both members should have a presence row');
  assert.strictEqual(pres!.filter((r) => r.at_spot).length, 1, 'exactly one of us is there');
  ok('the app can see she is there and I am not');
}

// A client still cannot speak for anyone but itself.
{
  const { c } = await as('joanne@echo.test');
  const mia = await as('mia@echo.test');
  const { error } = await c.from('presence').upsert(
    { capsule_id: CAPSULE, user_id: mia.uid, at_spot: false },
    { onConflict: 'capsule_id,user_id' },
  );
  assert.ok(error, "one account was able to write the other's presence row");
  ok("one client cannot write another account's presence row");
}

// You arrive. That is the last condition.
await setAtSpot('joanne@echo.test', true);
{
  const { c } = await as('joanne@echo.test');
  const { data: open } = await c.rpc('capsule_is_open', { cid: CAPSULE });
  assert.strictEqual(open, true, 'both at the spot should open it');
  ok('the capsule opens once we are both there');

  const { data: cards } = await c.from('sealed_cards').select('*').eq('capsule_id', CAPSULE);
  assert.strictEqual(cards!.length, 2, `open: expected both cards, got ${cards!.length}`);
  ok('open: her card is now in the response');

  const { error: layerErr } = await c.from('layers').select('id').eq('capsule_id', CAPSULE);
  assert.ok(!layerErr, `layers unreadable: ${layerErr?.message}. Has migration-002 been run?`);
  ok('layers are readable once the capsule is open');
}

// Walking away reseals it.
await setAtSpot('joanne@echo.test', false);
{
  const { c } = await as('joanne@echo.test');
  const { data: open } = await c.rpc('capsule_is_open', { cid: CAPSULE });
  assert.strictEqual(open, false, 'leaving must reseal it');
  const { data: cards } = await c.from('sealed_cards').select('*').eq('capsule_id', CAPSULE);
  assert.strictEqual(cards!.length, 1, 'and stop delivering her card');
  ok('walking away reseals it, and her card stops being delivered');
}

// Leave it ready to demo: she is there, you are not.
await setAtSpot('mia@echo.test', true);

console.log(`\n${n} checks passed. Mia is at the spot, you are not: ready to demo.\n`);
