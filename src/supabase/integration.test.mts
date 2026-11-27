// Integration test against the real Supabase project. Needs .env filled in.
//   npm run test:db
//
// This is the test that matters: it proves the sealed-cards policy actually
// withholds rows, by asking for them as a real signed-in user rather than
// trusting the app. Requirement 4.
//
// It leaves the project as it found it: both presence rows back to false.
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
  assert.strictEqual(open, false, 'capsule must be sealed with nobody at the spot');
  ok('capsule_is_open is false while nobody is at the spot');

  const { data: cards, error } = await c.from('sealed_cards').select('*').eq('capsule_id', CAPSULE);
  assert.ok(!error, error?.message);
  assert.strictEqual(cards!.length, 1, `sealed: expected only my own card, got ${cards!.length}`);
  ok('sealed: the response contains one card, mine, and not the other');

  const { data: presence } = await c.from('presence').select('user_id, at_spot').eq('capsule_id', CAPSULE);
  assert.strictEqual(presence!.length, 2, 'both members should have a presence row');
  ok('both presence rows are readable by a member');
}

// The security property: a phone cannot say the other person is here.
{
  const { c } = await as('joanne@echo.test');
  const mia = await as('mia@echo.test');
  const { error } = await c.from('presence').upsert(
    { capsule_id: CAPSULE, user_id: mia.uid, at_spot: true },
    { onConflict: 'capsule_id,user_id' },
  );
  assert.ok(error, 'Joanne was able to write Mia\'s presence row, which the policy must forbid');
  ok('one phone cannot write the other person\'s presence row');
}

// Now both arrive, which is the unlock condition.
await setAtSpot('joanne@echo.test', true);
await setAtSpot('mia@echo.test', true);

{
  const { c } = await as('joanne@echo.test');
  const { data: open } = await c.rpc('capsule_is_open', { cid: CAPSULE });
  assert.strictEqual(open, true, 'capsule should open with both at the spot');
  ok('capsule_is_open flips to true once both are at the spot');

  const { data: cards } = await c.from('sealed_cards').select('*').eq('capsule_id', CAPSULE);
  assert.strictEqual(cards!.length, 2, `open: expected both cards, got ${cards!.length}`);
  ok('open: the other person\'s card is now in the response');
}

// Put it back so the demo starts sealed.
await setAtSpot('joanne@echo.test', false);
await setAtSpot('mia@echo.test', false);

{
  const { c } = await as('joanne@echo.test');
  const { data: cards } = await c.from('sealed_cards').select('*').eq('capsule_id', CAPSULE);
  assert.strictEqual(cards!.length, 1, 'leaving the spot must reseal it');
  ok('walking away reseals it, and the card stops being delivered');
}

// The other half of requirement 4: the arrival has to reach the first phone on
// its own, within about two seconds, with nobody tapping anything. This is the
// check that catches Realtime not being enabled on the table, which otherwise
// fails silently and only shows up with two phones in the room.
{
  const { c: joanne } = await as('joanne@echo.test');

  const latency = await new Promise<number>((resolve, reject) => {
    let t0 = 0;
    const timer = setTimeout(
      () => reject(new Error(
        'no realtime event within 8s. Is presence in the supabase_realtime ' +
        'publication? See the last block of schema.sql',
      )),
      8000,
    );

    const channel = joanne
      .channel('test:presence')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'presence', filter: `capsule_id=eq.${CAPSULE}` },
        () => { clearTimeout(timer); joanne.removeChannel(channel); resolve(Date.now() - t0); },
      )
      .subscribe((status) => {
        if (status !== 'SUBSCRIBED') return;
        t0 = Date.now();
        // Mia arrives, from her own session, as the second phone would.
        setAtSpot('mia@echo.test', true).catch(reject);
      });
  });

  assert.ok(latency < 4000, `realtime took ${latency}ms, too slow to feel automatic`);
  ok(`the other phone's arrival lands in ${latency}ms, with nothing tapped`);
}

await setAtSpot('mia@echo.test', false);

console.log(`\n${n} checks passed. Project left sealed.\n`);
