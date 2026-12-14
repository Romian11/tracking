interface GmailMessage { id: string; body: string; receivedAt: number }
import type { Transaction } from '../types';
interface GmailResult { messages?: GmailMessage[]; account?: string; startedAt?: number; disconnected?: boolean; error?: string }
const CHECKPOINT_KEY = 'fintrack_gmail_checkpoints';

let pending: ((result: GmailResult) => void) | undefined;
(window as any).onNativeGmailResult = (result: GmailResult) => {
  const resolve = pending;
  pending = undefined;
  resolve?.(result);
};

function callNative(method: 'syncGmail' | 'disconnectGmail', state?: object): Promise<GmailResult> {
  const native = (window as any).AndroidInterface;
  if (!native || typeof native[method] !== 'function') return Promise.reject(new Error('Gmail sync is available in the updated Android app.'));
  if (pending) return Promise.reject(new Error('A Gmail operation is already running.'));
  return new Promise((resolve, reject) => {
    pending = result => result.error ? reject(new Error(result.error)) : resolve(result);
    try { if (method === 'syncGmail') native[method](JSON.stringify(state)); else native[method](); } catch { pending = undefined; reject(new Error('Could not start Gmail operation.')); }
  });
}

function checkpoints(): Record<string, number> {
  try { return JSON.parse(localStorage.getItem(CHECKPOINT_KEY) || '{}'); } catch { return {}; }
}
export async function syncGmail(transactions: Transaction[]): Promise<GmailResult> {
  const knownIds = transactions.flatMap(t => (t.alerts || []).filter(a => a.channel === 'email').map(a => a.sourceId));
  return callNative('syncGmail', { checkpoints: checkpoints(), knownIds });
}
export function saveGmailCheckpoint(account: string, startedAt: number): void {
  localStorage.setItem(CHECKPOINT_KEY, JSON.stringify({ ...checkpoints(), [account]: startedAt }));
}
export async function disconnectGmail(): Promise<void> { await callNative('disconnectGmail'); }
