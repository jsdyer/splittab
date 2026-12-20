import test from 'node:test';
import assert from 'node:assert/strict';
import { settle, validDraft, cents, namesToAdd } from '../web/model.mjs';
import { readFileSync } from 'node:fs';
const examples = JSON.parse(readFileSync(new URL('../web/examples.json', import.meta.url)));
test('examples balance to the cent, including multi-payer and participation subsets', () => {
  assert.ok(examples.every(e => validDraft(e.state)));
  const results = examples.map(e => settle(e.state));
  assert.deepEqual(results.map(r => r.total), [24000,7120,5000]);
  assert.deepEqual(results[0].balances.map(a => a.balance),[9000,-3000,-6000]);
  assert.deepEqual(results[1].transfers,[{from:'Jo',to:'Mina',amount:1720}]);
  assert.deepEqual(results[2].balances.map(a => a.share),[1667,1667,1666]);
  for (const r of results) {
    const net = new Map(r.balances.map(a => [a.name,a.balance]));
    for (const t of r.transfers) {
      net.set(t.from,net.get(t.from)+t.amount); net.set(t.to,net.get(t.to)-t.amount);
    }
    assert.ok([...net.values()].every(n => n === 0));
  }
});
test('payer can cover another person and duplicate participants are rejected', () => {
  const s={people:['constructor','A'],expenses:[{payer:'A',name:'Lunch',amount:'10.07',participants:['constructor']}]};
  assert.ok(validDraft(s));
  assert.deepEqual(settle(s).transfers,[{from:'constructor',to:'A',amount:1007}]);
  s.expenses[0].participants.push('constructor');
  assert.equal(validDraft(s),false);
  for (const bad of ['9.999','-3','1e4','0']) assert.throws(()=>cents(bad));
});

test('bulk entry preserves order and checks both existing and incoming names before adding', () => {
  const group = ['Sam'];
  assert.deepEqual(namesToAdd(group, ' Alex, Bea, \r\nCam, ', true), ['Alex', 'Bea', 'Cam']);
  assert.deepEqual(namesToAdd(group, ' West, Max ', false), ['West, Max']);
  for (const invalid of ['Jo, jo', 'Jo, SAM', ' , \n,', 'Jo, ' + 'a'.repeat(61)]) {
    assert.throws(() => namesToAdd(group, invalid, true));
  }
  assert.deepEqual(group, ['Sam']);
});
