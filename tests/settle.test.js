const test = require('node:test');
const assert = require('node:assert/strict');
const { settle } = require('../src/services/settle');

test('one debtor pays two creditors', () => {
  const transfers = settle([
    { name: 'Alex', net_cents: 2000 },
    { name: 'Maria', net_cents: 500 },
    { name: 'John', net_cents: -2500 },
  ]);
  assert.deepEqual(transfers, [
    { from: 'John', to: 'Alex', amount_cents: 2000 },
    { from: 'John', to: 'Maria', amount_cents: 500 },
  ]);
});

test('no transfers when everyone is settled', () => {
  assert.deepEqual(settle([{ name: 'A', net_cents: 0 }, { name: 'B', net_cents: 0 }]), []);
});

test('two debtors and one creditor', () => {
  const transfers = settle([
    { name: 'Anna', net_cents: 3000 },
    { name: 'Ben', net_cents: -1000 },
    { name: 'Cleo', net_cents: -2000 },
  ]);
  assert.deepEqual(transfers, [
    { from: 'Cleo', to: 'Anna', amount_cents: 2000 },
    { from: 'Ben', to: 'Anna', amount_cents: 1000 },
  ]);
});

test('payments cancel every balance exactly', () => {
  const members = [
    { name: 'A', net_cents: 1234 }, { name: 'B', net_cents: -34 },
    { name: 'C', net_cents: -700 }, { name: 'D', net_cents: -500 },
  ];
  const left = Object.fromEntries(members.map((m) => [m.name, m.net_cents]));
  settle(members).forEach((t) => { left[t.from] += t.amount_cents; left[t.to] -= t.amount_cents; });
  assert.deepEqual(Object.values(left), [0, 0, 0, 0]);
});
