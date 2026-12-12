import test from 'node:test';
import assert from 'node:assert/strict';
import { checkAnswer } from './checker.js';
import { examples } from './examples.js';

for (const [name, policy, answer, expected] of examples) {
  test(name, () => {
    const {claims} = checkAnswer(policy, answer);
    assert.deepEqual(claims.map(c => c.verdict), expected);
    for (const c of claims) {
      if (c.verdict !== 'unsupported') assert.ok(c.evidence.length);
      for (const e of c.evidence) assert.ok(policy.includes(e.text));
    }
  });
}

const fee = 'The delivery fee is $5.';
for (const answer of ['The delivery fee is $5 per item.', 'The cancellation fee is $5.',
  'The delivery fee is $5.50 per order.', 'The delivery fee is $5?', 'The delivery fee is $5 unless you subscribe.']) {
  test(answer, () => assert.equal(checkAnswer(fee, answer).claims[0].verdict, 'unsupported'));
}
test('same subject, different fee', () => {
  const {claims} = checkAnswer('The cancellation fee is $2. '+fee, 'The delivery fee is $2.');
  assert.equal(claims[0].verdict, 'contradicted');
  assert.equal(claims[0].evidence[0].id, 2);
});
test('inconsistent reference', () => {
  const c = checkAnswer('Pickup is free. Pickup is not free.', 'Pickup is free.').claims[0];
  assert.equal(c.verdict, 'unsupported');
  assert.equal(c.evidence.length, 2);
});
test('separate independent clauses', () => {
  assert.deepEqual(checkAnswer('Pickup is free.', 'Pickup is free and delivery is free.').counts,
    {supported:1, unsupported:1, contradicted:0});
});
test('empty input', () => {
  assert.throws(() => checkAnswer('', fee));
  assert.throws(() => checkAnswer(fee, '  '));
});
test('changed deadline with the same starting event', () => {
  assert.equal(checkAnswer(examples[0][1], 'You can return items within 60 days of purchase.').claims[0].verdict, 'contradicted');
});
test('do not silently drop units or eligibility', () => {
  for (const policy of ['The return window is 14 hours.', 'The return window is 14 days for members.'])
    assert.equal(checkAnswer(policy, 'The return window is 14 days.').claims[0].verdict, 'unsupported');
});
