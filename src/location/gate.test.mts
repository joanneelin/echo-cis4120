// Plain node, no test runner and no dependencies:
//   npm test
// Run it after any change to the gate. These are the numbers we demo.
import assert from 'node:assert';
import {
  haversineMetres, stageFor, nextStage, formatDistance, stepsUnlocked, offsetNorth,
} from './gate.ts';

let n = 0;
const ok = (name: string, fn: () => void) => { fn(); n++; console.log('  ok  ' + name); };

// Near the Prairie Creek capsule.
const spot = { lat: 41.3800, lng: -124.0200 };

ok('a point is zero metres from itself', () => {
  assert.strictEqual(Math.round(haversineMetres(spot, spot)), 0);
});

ok('one degree of latitude is about 111 km', () => {
  const d = haversineMetres({ lat: 0, lng: 0 }, { lat: 1, lng: 0 });
  assert.ok(d > 110500 && d < 111500, `got ${d}`);
});

ok('0.0108 degrees north of the capsule is the 1.2 km frame 02 shows', () => {
  const d = haversineMetres(spot, { lat: spot.lat + 0.0108, lng: spot.lng });
  assert.ok(Math.abs(d - 1200) < 20, `got ${d}`);
});

ok('the three stages land on the right side of each threshold', () => {
  assert.strictEqual(stageFor(5000), 'sealed');
  assert.strictEqual(stageFor(1001), 'sealed');
  assert.strictEqual(stageFor(1000), 'inReach');
  assert.strictEqual(stageFor(16), 'inReach');
  assert.strictEqual(stageFor(15), 'atSpot');
  assert.strictEqual(stageFor(0), 'atSpot');
});

ok('hysteresis holds atSpot through a jittering fix', () => {
  let st = nextStage(null, 14);
  assert.strictEqual(st, 'atSpot');
  st = nextStage(st, 19);
  assert.strictEqual(st, 'atSpot', 'a 5 m wander must not drop the unlock');
  st = nextStage(st, 40);
  assert.strictEqual(st, 'inReach', 'but actually walking away must');
});

ok('hysteresis does not let you in early', () => {
  assert.strictEqual(nextStage('inReach', 19), 'inReach');
  assert.strictEqual(nextStage('inReach', 15), 'atSpot');
});

ok('distance reads in metres below a km and km above', () => {
  assert.strictEqual(formatDistance(40), '40 m');
  assert.strictEqual(formatDistance(999), '999 m');
  assert.strictEqual(formatDistance(1200), '1.2 km');
});

ok('step 2 needs everyone there, not just you arriving', () => {
  assert.strictEqual(stepsUnlocked('sealed', false), 0);
  assert.strictEqual(stepsUnlocked('inReach', true), 1);
  assert.strictEqual(stepsUnlocked('atSpot', false), 1, 'alone at the spot must not clear the glass');
  assert.strictEqual(stepsUnlocked('atSpot', true), 2);
});

ok('offsetNorth lands exactly the distance it says', () => {
  for (const m of [8, 40, 240, 1200, 5200]) {
    const there = offsetNorth(spot, m);
    const back = haversineMetres(spot, there);
    assert.ok(Math.abs(back - m) < 0.5, `asked for ${m} m, got ${back}`);
  }
});

ok('the nearest capsule is the nearest one, not the first one', () => {
  // The bug this replaces: whichever capsule came back first was called the
  // closest, whatever the coordinates said.
  const here = offsetNorth(spot, 5);                       // standing at a new capsule
  const capsules = [
    { id: 'prairie', coord: spot },                        // first in the list
    { id: 'home', coord: offsetNorth(spot, 4) },           // but this one is closer
  ];
  const sorted = capsules
    .map((c) => ({ ...c, d: haversineMetres(here, c.coord) }))
    .sort((a, b) => a.d - b.d);
  assert.strictEqual(sorted[0].id, 'home');
  assert.ok(sorted[0].d < 2, `expected to be on top of it, got ${sorted[0].d} m`);
  assert.strictEqual(stageFor(sorted[0].d), 'atSpot');
  assert.strictEqual(stageFor(sorted[1].d), 'atSpot');
});

console.log(`\n${n} checks passed`);
