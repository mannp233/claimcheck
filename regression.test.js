import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { checkAnswer } from './checker.js';

for (const [policy, answer] of [
  ['Premium members only:\nPickup is free.', 'Pickup is free.'],
  ['# Gold plan\nDelivery is free.', 'Delivery is free.'],
  ['Fee is 10² dollars.', 'Fee is 102 dollars.'],
  ['Returns are accepted within 30 days.', 'Returns are accepted within 10 days.'],
  ['Pickup is free and delivery is free for members.', 'Pickup is free.'],
  ['Delivery is free; only for members.', 'Delivery is free.'],
  ['Delivery is free.', 'Delivery is free and pickup is free if you subscribe.']
]) test('abstain: ' + policy.replace('\n',' '), () => {
  const report = checkAnswer(policy, answer);
  assert.equal(report.counts.unsupported, 1);
  assert.equal(report.claims.length, 1);
});

test('decimal fee conflict', () => {
  assert.equal(checkAnswer('The delivery fee is $2.50.', 'The delivery fee is $3.50.').counts.contradicted, 1);
});
test('reject invalid inputs without returning partial results', () => {
  for (const bad of [null, {}, '???', 42]) assert.throws(() => checkAnswer(bad, 'Answer'), TypeError);
  for (const [policy, answer] of [['a'.repeat(30001),'ok'],['ok','a'.repeat(6001)],
    ['a. '.repeat(251),'ok'],['ok','a. '.repeat(61)]])
    assert.throws(() => checkAnswer(policy, answer), RangeError);
});
test('CLI returns machine-readable output and rejects missing arguments', () => {
  const run = (...args) => spawnSync(process.execPath, ['cli.js', ...args], {encoding:'utf8'});
  const result = run('Pickup is free.', 'Pickup is free.');
  assert.equal(result.status, 0);
  assert.equal(JSON.parse(result.stdout).counts.supported, 1);
  assert.equal(run('policy').status, 1);
});
