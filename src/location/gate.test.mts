// Plain node, no test runner and no dependencies:
//   npm test
// Run it after any change to the gate. These are the numbers we demo.
import assert from 'node:assert';
import {
  haversineMetres, stageFor, nextStage, formatDistance, stepsUnlocked,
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

ok('the ladder tracks the stage, and step 3 still needs the retake', () => {
  assert.strictEqual(stepsUnlocked('sealed'), 0);
  assert.strictEqual(stepsUnlocked('inReach'), 1);
  assert.strictEqual(stepsUnlocked('atSpot'), 2, 'arriving clears the glass');
  // 3 is never returned: only the retake unlocks the last step.
  assert.ok(([0, 1, 2] as const).includes(stepsUnlocked('atSpot')));
});

console.log(`\n${n} checks passed`);
