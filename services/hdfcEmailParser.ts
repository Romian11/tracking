import type { TransactionCandidate } from '../types';

// Accept only the specific HDFC UPI alert structure that has been verified.
export function parseHdfcEmail(body: string, sourceId: string, receivedAt: number): TransactionCandidate | null {
  const text = body.replace(/\s+/g, ' ').trim();
  if (!/\bHDFC\s+Bank\b/i.test(text) || /\b(?:otp|one.time password|will be debited|pending|failed)\b/i.test(text)) return null;
  const match = text.match(/(?:Rs\.?|INR|₹)\s*([\d,]+(?:\.\d{1,2})?)\s+is\s+(debited|credited)\s+(?:from|to)\s+your\s+account\s+ending\s+(\d{4})\s+towards\s+VPA\s+[^\s]+\s*\(([^)]+)\)\s+on\s+(\d{1,2})[-/](\d{1,2})[-/](\d{2}|\d{4})/i);
  const reference = text.match(/\bUPI\s+transaction\s+reference\s+no\.?\s*:\s*(\d{8,})\b/i)?.[1];
  if (!match || !reference || !sourceId || !Number.isFinite(receivedAt)) return null;
  const amount = Number(match[1].replace(/,/g, ''));
  const year = Number(match[7].length === 2 ? `20${match[7]}` : match[7]);
  const month = Number(match[6]);
  const day = Number(match[5]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (!(amount > 0) || date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return {
    amount, merchant: match[4].trim(), source: 'UPI', type: match[2].toLowerCase() === 'debited' ? 'Debit' : 'Credit',
    bank: 'HDFC', accountSuffix: match[3], reference,
    transactionDate: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
    receivedAt, alert: { channel: 'email', sourceId, receivedAt }
  };
}
