import type { CategorizationRule, Transaction, TransactionCandidate } from '../types';

export type IngestionResult = { transactions: Transaction[]; status: 'added' | 'linked' | 'duplicate' | 'conflict'; transaction?: Transaction };

export function ingestTransaction(transactions: Transaction[], candidate: TransactionCandidate, rules: CategorizationRule[] = []): IngestionResult {
  let conflict = false;
  if (transactions.some(t => t.alerts?.some(a => a.channel === candidate.alert.channel && a.sourceId === candidate.alert.sourceId))) {
    return { transactions, status: 'duplicate' };
  }
  // Old SMS records used this signature before provenance was introduced.
  if (candidate.alert.channel === 'sms' && candidate.signature && transactions.some(t => !t.alerts?.length && t.signature === candidate.signature && t.timestamp === candidate.receivedAt)) {
    return { transactions, status: 'duplicate' };
  }
  if (candidate.reference && candidate.bank) {
    const refs = transactions.filter(t => t.reference === candidate.reference && t.bank === candidate.bank);
    if (refs.length) {
      const compatible = refs.filter(t => Math.round(t.amount * 100) === Math.round(candidate.amount * 100) && t.type === candidate.type && (!t.accountSuffix || !candidate.accountSuffix || t.accountSuffix === candidate.accountSuffix));
      if (refs.length !== 1 || compatible.length !== 1) {
        conflict = true;
      } else {
        const existing = compatible[0];
        const updated: Transaction = { ...existing, alerts: [...(existing.alerts || []), candidate.alert], accountSuffix: existing.accountSuffix || candidate.accountSuffix, transactionDate: existing.transactionDate || candidate.transactionDate };
        return { transactions: transactions.map(t => t.id === existing.id ? updated : t), status: 'linked', transaction: updated };
      }
    }
  }
  const rule = rules.find(r => r.merchantName.toLowerCase() === candidate.merchant.toLowerCase());
  const timestamp = new Date(candidate.receivedAt);
  if (candidate.transactionDate) {
    const [year, month, day] = candidate.transactionDate.split('-').map(Number);
    timestamp.setFullYear(year, month - 1, day);
  }
  const tx: Transaction = {
    id: crypto.randomUUID(), amount: candidate.amount, merchant: candidate.merchant, timestamp: timestamp.getTime(),
    source: candidate.source, type: candidate.type, categoryId: rule?.categoryId || candidate.suggestedCategoryId || null,
    rawSms: candidate.rawSms, signature: candidate.signature, reference: candidate.reference, accountSuffix: candidate.accountSuffix,
    bank: candidate.bank, transactionDate: candidate.transactionDate, alerts: [candidate.alert], isExcluded: false, isSeen: false
  };
  return { transactions: [tx, ...transactions], status: conflict ? 'conflict' : 'added', transaction: tx };
}

export function smsCandidate(body: string, parsed: { amount: number; merchant: string; source: TransactionCandidate['source']; type: TransactionCandidate['type']; signature: string; suggestedCategoryId?: string; reference?: string; accountSuffix?: string; transactionDate?: string; bank?: string }, receivedAt: number): TransactionCandidate {
  return { ...parsed, receivedAt, rawSms: body, alert: { channel: 'sms', sourceId: `${parsed.signature}:${receivedAt}`, receivedAt } };
}
