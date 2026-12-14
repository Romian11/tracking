import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

test('sync passes account checkpoints and only persisted email alert ids to Android', async () => {
  const storage = new Map();
  globalThis.localStorage = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) };
  let request;
  globalThis.window = { AndroidInterface: { syncGmail: json => {
    request = JSON.parse(json);
    window.onNativeGmailResult({ account: 'account-a', startedAt: 1234, messages: [] });
  } } };
  const bundle = await build({ entryPoints: ['services/gmail.ts'], bundle: true, platform: 'node', format: 'esm', write: false });
  const gmail = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
  gmail.saveGmailCheckpoint('account-a', 1000);
  gmail.saveGmailCheckpoint('account-b', 900);
  await gmail.syncGmail([{ alerts: [{ channel: 'email', sourceId: 'account-a:msg1' }, { channel: 'sms', sourceId: 'sms1' }] }]);
  assert.deepEqual(request, { checkpoints: { 'account-a': 1000, 'account-b': 900 }, knownIds: ['account-a:msg1'] });
});
