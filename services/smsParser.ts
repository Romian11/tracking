
import { TransactionSource, TransactionType } from '../types';
import { GLOBAL_KEYWORD_RULES } from '../constants';
import { parse, isValid } from 'date-fns';

interface ParsedTransaction {
  amount: number;
  merchant: string;
  source: TransactionSource;
  type: TransactionType;
  signature: string;
  suggestedCategoryId?: string;
  extractedTimestamp?: number;
}

function generateSignature(text: string): string {
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    const char = text.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return `sms_sig_${Math.abs(hash)}`;
}

/**
 * Deterministically attempts to find a date in the SMS body.
 * Supports common Indian bank formats: DD-MMM-YY, DD/MM/YY, DD-MM-YYYY
 */
function extractDate(body: string): number | undefined {
  const patterns = [
    // DD-MMM-YY (12-OCT-23)
    { regex: /(\d{1,2})-([A-Za-z]{3})-(\d{2,4})/, format: 'dd-MMM-yy' },
    // DD/MM/YY or DD/MM/YYYY
    { regex: /(\d{1,2})\/(\d{1,2})\/(\d{2,4})/, format: 'dd/MM/yy' },
    // DD-MM-YY or DD-MM-YYYY
    { regex: /(\d{1,2})-(\d{1,2})-(\d{2,4})/, format: 'dd-MM-yy' }
  ];

  for (const p of patterns) {
    const match = body.match(p.regex);
    if (match) {
      try {
        const dateStr = match[0];
        // Note: For 2-digit years, date-fns handles them relative to current century
        const parsed = parse(dateStr.toUpperCase(), p.format, new Date());
        if (isValid(parsed)) return parsed.getTime();
      } catch (e) {
        continue;
      }
    }
  }
  return undefined;
}

function findCategoryByKeywords(merchant: string, body: string): string | undefined {
  const input = (merchant + " " + body).toLowerCase();
  for (const [categoryId, keywords] of Object.entries(GLOBAL_KEYWORD_RULES)) {
    if (keywords.some(keyword => input.includes(keyword.toLowerCase()))) {
      return categoryId;
    }
  }
  return undefined;
}

export function parseSms(body: string): ParsedTransaction | null {
  const lowercaseBody = body.toLowerCase();
  
  const debitKeywords = ['debited', 'spent', 'paid', 'sent', 'transfer', 'txn of', 'deducted', 'purchase', 'paying'];
  const creditKeywords = ['credited', 'received', 'deposited', 'added to', 'refund', 'reversal'];

  const isDebit = debitKeywords.some(k => lowercaseBody.includes(k));
  const isCredit = creditKeywords.some(k => lowercaseBody.includes(k));

  if (!isDebit && !isCredit) return null;

  const type: TransactionType = isCredit ? 'Credit' : 'Debit';

  let amountMatch = body.match(/(?:RS|INR|₹|Rs\.?)\s?([\d,]+(?:\.\d{1,2})?)/i);
  if (!amountMatch) {
    amountMatch = body.match(/(?:debited|credited|deducted|spent|received|paid)\s+(?:by|of|rs\.?|inr|₹)?\s?([\d,]+(?:\.\d{1,2})?)/i);
  }

  if (!amountMatch) return null;
  const amount = parseFloat(amountMatch[1].replace(/,/g, ''));
  if (isNaN(amount)) return null;

  let merchant = 'Unknown Merchant';
  if (type === 'Debit') {
    const upiMatch = body.match(/(?:to|at|transfer to|trf to)\s+([^.\n\r]+?)\s+(on|at|ref|vpa|from|date|using|via|link)/i);
    const infoMatch = body.match(/Info:\s*([^.\n\r]+?)(?:\.|:|$|Avl)/i);
    merchant = (upiMatch?.[1] || infoMatch?.[1] || 'Unknown').trim();
  } else {
    const fromMatch = body.match(/from\s+([^.\n\r]+?)\s+(on|at|ref|to|date|via)/i);
    merchant = (fromMatch?.[1] || 'Income Source').trim();
  }

  merchant = merchant.split(/\s(refno|ref|on|at|date|if|using|a\/c|acct|via|vpa|linked)\b/i)[0].trim();
  if (merchant.length > 40) merchant = merchant.substring(0, 40) + '...';

  let source: TransactionSource = 'Bank';
  if (lowercaseBody.includes('upi') || lowercaseBody.includes('vpa') || lowercaseBody.includes('gpay')) {
    source = 'UPI';
  }

  return { 
    amount, 
    merchant: merchant || 'Unknown Merchant', 
    source, 
    type, 
    signature: generateSignature(body),
    suggestedCategoryId: findCategoryByKeywords(merchant, body),
    extractedTimestamp: extractDate(body)
  };
}
