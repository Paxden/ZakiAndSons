import test from 'node:test';
import assert from 'node:assert/strict';
import { copyAccount } from '../src/utils/copyAccount.js';

// A tiny in-memory stand-in for a MongoDB database: just the calls copyAccount makes.
function fakeDb(data) {
  const reads = { writes: 0 };
  const match = (doc, filter) =>
    Object.entries(filter).every(([k, v]) => {
      if (v && typeof v === 'object' && '$in' in v) return v.$in.map(String).includes(String(doc[k]));
      if (v && typeof v === 'object' && '$ne' in v) return String(doc[k]) !== String(v.$ne);
      return String(doc[k]) === String(v);
    });
  return {
    reads,
    data,
    collection(name) {
      data[name] ||= [];
      return {
        findOne: async (f) => data[name].find((d) => match(d, f)) || null,
        find: (f) => ({ toArray: async () => data[name].filter((d) => match(d, f)) }),
        countDocuments: async (f) => data[name].filter((d) => match(d, f)).length,
        replaceOne: async (f, doc) => {
          reads.writes++;
          const i = data[name].findIndex((d) => match(d, f));
          if (i === -1) data[name].push(doc);
          else data[name][i] = doc;
        },
      };
    },
  };
}

const boss = { _id: 'u1', email: 'boss@zaki.ng', name: 'Boss', password: 'hash' };
const other = { _id: 'u2', email: 'other@x.ng', name: 'Other', password: 'hash2' };
const seed = () => ({
  users: [boss, other],
  businesses: [
    { _id: 'b1', owner: 'u1', name: 'Zaki and Sons', signatureData: 'sig', counters: { receipt2026: 4 } },
    { _id: 'b2', owner: 'u1', name: 'Zaki Gold' },
    { _id: 'b3', owner: 'u2', name: 'Someone else' },
  ],
  receipts: [
    { _id: 'r1', business: 'b1', docType: 'receipt', receiptNumber: 'ZSR-2026-00001' },
    { _id: 'r2', business: 'b2', docType: 'invoice', receiptNumber: 'ZGI-2026-00001' },
    { _id: 'r3', business: 'b3', docType: 'receipt', receiptNumber: 'X-1' },
  ],
});

test('preview reports what would be copied and changes nothing', async () => {
  const source = fakeDb(seed());
  const target = fakeDb({});
  const r = await copyAccount({ source, target, email: ' Boss@Zaki.ng ' });
  assert.equal(r.applied, false);
  assert.deepEqual(r.plan.companies, ['Zaki and Sons', 'Zaki Gold']);
  assert.equal(r.plan.receipts, 2);
  assert.deepEqual(r.plan.byType, { receipt: 1, invoice: 1 });
  assert.equal(target.reads.writes, 0);
});

test('apply copies only that account, keeps ids, signature and counters, and leaves the source alone', async () => {
  const source = fakeDb(seed());
  const target = fakeDb({});
  const r = await copyAccount({ source, target, email: 'boss@zaki.ng', apply: true });
  assert.equal(r.applied, true);
  assert.deepEqual(target.data.users.map((u) => u._id), ['u1']);
  assert.deepEqual(target.data.businesses.map((b) => b._id), ['b1', 'b2']);
  assert.deepEqual(target.data.receipts.map((x) => x._id), ['r1', 'r2']);
  assert.equal(target.data.users[0].password, 'hash');
  assert.equal(target.data.businesses[0].signatureData, 'sig');
  assert.equal(target.data.businesses[0].counters.receipt2026, 4);
  assert.equal(source.data.users.length, 2);
  assert.equal(source.data.receipts.length, 3);
});

test('running it twice does not create duplicates', async () => {
  const source = fakeDb(seed());
  const target = fakeDb({});
  await copyAccount({ source, target, email: 'boss@zaki.ng', apply: true });
  await copyAccount({ source, target, email: 'boss@zaki.ng', apply: true });
  assert.equal(target.data.users.length, 1);
  assert.equal(target.data.businesses.length, 2);
  assert.equal(target.data.receipts.length, 2);
});

test('unknown email and a clashing account in the target both stop the copy', async () => {
  await assert.rejects(copyAccount({ source: fakeDb(seed()), target: fakeDb({}), email: 'nobody@x.ng' }), /No account/);
  const target = fakeDb({ users: [{ _id: 'zzz', email: 'boss@zaki.ng' }] });
  await assert.rejects(copyAccount({ source: fakeDb(seed()), target, email: 'boss@zaki.ng', apply: true }), /different account/);
  assert.equal(target.reads.writes, 0);
});
