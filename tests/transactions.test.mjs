import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

const bundle = await build({ stdin: { contents: "export { parseSms } from './services/smsParser'; export { parseHdfcEmail } from './services/hdfcEmailParser'; export { ingestTransaction, smsCandidate } from './services/transactionIngestion';", resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'esm', write: false });
const { parseSms, parseHdfcEmail, ingestTransaction, smsCandidate } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const received = new Date('2026-12-09T06:00:00Z').getTime();
const email = 'Dear Customer, Greetings from HDFC Bank! Rs.200.00 is debited from your account ending 2229 towards VPA *****cwfu@pty (THE FIT FOOD) on 09-12-26. UPI transaction reference no.: 222456752077.';
const sms = 'Sent Rs.156.00\nFrom HDFC Bank A/C *2229\nTo KAUSHAL KUMAR\nOn 07/12/26\nRef 222284915067\nNot You?\nCall 18002586161/SMS BLOCK UPI to 7308080808';

test('parses the supplied HDFC email and SMS formats', () => {
  const e = parseHdfcEmail(email, 'account:message', received);
  assert.deepEqual([e.amount, e.type, e.accountSuffix, e.merchant, e.transactionDate, e.reference], [200, 'Debit', '2229', 'THE FIT FOOD', '2026-12-09', '222456752077']);
  const s = parseSms(sms, received);
  assert.deepEqual([s.amount, s.type, s.accountSuffix, s.merchant, s.transactionDate, s.reference], [156, 'Debit', '2229', 'KAUSHAL KUMAR', '2026-12-07', '222284915067']);
});

test('links matching references in either order, preserving edits and handling repeat scans', () => {
  const e = parseHdfcEmail(email, 'account:message', received);
  const body = sms.replace('156.00', '200.00').replace('222284915067', '222456752077');
  const s = smsCandidate(body, parseSms(body, received), received);
  for (const [first, second] of [[e, s], [s, e]]) {
    const added = ingestTransaction([], first);
    added.transaction.customName = 'My edit';
    const linked = ingestTransaction(added.transactions, second);
    assert.equal(linked.status, 'linked');
    assert.equal(linked.transactions.length, 1);
    assert.equal(linked.transaction.customName, 'My edit');
    assert.equal(linked.transaction.alerts.length, 2);
    assert.equal(ingestTransaction(linked.transactions, second).status, 'duplicate');
  }
});

test('does not merge conflicts or unrelated same-value payments', () => {
  const e = parseHdfcEmail(email, 'account:message', received);
  const existing = ingestTransaction([], e).transactions;
  assert.equal(ingestTransaction(existing, { ...e, amount: 201, alert: { ...e.alert, sourceId: 'other' } }).status, 'conflict');
  const distinct = ingestTransaction(existing, { ...e, reference: '999999999999', alert: { ...e.alert, sourceId: 'other' } });
  assert.equal(distinct.status, 'added');
  assert.equal(distinct.transactions.length, 2);
  assert.equal(parseHdfcEmail(email.replace('09-12-26', '39-12-26'), 'bad', received), null);
});
