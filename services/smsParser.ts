
import { TransactionSource, TransactionType } from '../types';
import { GLOBAL_KEYWORD_RULES } from '../constants';

interface ParsedTransaction {
  amount: number;
  merchant: string;
  source: TransactionSource;
  type: TransactionType;
  signature: string; // Hash for idempotency
  suggestedCategoryId?: string;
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
 * Runs deterministic keyword matching against the merchant name and SMS body.
 */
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
  
  const debitKeywords = [
    'debited', 'spent', 'paid', 'sent', 'transfer', 'txn of', 
    'deducted', 'e-mandate', 'mandate', 'autopay', 'trf to', 'purchase', 'paying'
  ];
  
  const creditKeywords = [
    'credited', 'received', 'deposited', 'added to', 'refund', 'reversal'
  ];

  const isDebit = debitKeywords.some(k => lowercaseBody.includes(k));
  const isCredit = creditKeywords.some(k => lowercaseBody.includes(k));

  if (!isDebit && !isCredit) return null;

  const type: TransactionType = isCredit ? 'Credit' : 'Debit';

  let amountMatch = body.match(/(?:RS|INR|₹|Rs\.?)\s?([\d,]+(?:\.\d{1,2})?)/i);
  if (!amountMatch) {
    amountMatch = body.match(/(?:debited|credited|deducted|spent|received|paid)\s+(?:by|of|rs\.?|inr|₹)?\s?([\d,]+(?:\.\d{1,2})?)/i);
  }

  if (!amountMatch) return null;
  const amountStr = amountMatch[1].replace(/,/g, '');
  const amount = parseFloat(amountStr);

  if (isNaN(amount)) return null;

  let merchant = 'Unknown Merchant';
  if (type === 'Debit') {
    const upiMatch = body.match(/(?:to|at|transfer to|trf to)\s+([^.\n\r]+?)\s+(on|at|ref|vpa|from|date|using|via|link)/i);
    const simplePaidMatch = body.match(/(?:paid|spent|sent)\s+(?:rs\.?|inr|₹)?\s?[\d,.]+\s+(?:to|at)\s+([^.\n\r]+?)(?:\s|$)/i);
    
    if (upiMatch) merchant = upiMatch[1].trim();
    else if (simplePaidMatch) merchant = simplePaidMatch[1].trim();
    else {
      const afterPaid = body.split(/paid\s+to|spent\s+at|sent\s+to/i)[1];
      if (afterPaid) merchant = afterPaid.split(/[.,\n\r]/)[0].trim();
    }
  } else {
    const fromMatch = body.match(/from\s+([^.\n\r]+?)\s+(on|at|ref|to|date|via)/i);
    const byMatch = body.match(/by\s+([^.\n\r]+?)\s+(on|at|ref|date|via)/i);
    merchant = (fromMatch?.[1] || byMatch?.[1] || 'Income Source').trim();
  }

  merchant = merchant.split(/\s(refno|ref|on|at|date|if|using|a\/c|acct|via|using|vpa|linked)\b/i)[0].trim();
  merchant = merchant.replace(/\s+via\s+upi$/i, '').trim();

  if (merchant.length > 30) merchant = merchant.substring(0, 30) + '...';

  let source: TransactionSource = 'Bank';
  if (lowercaseBody.includes('upi') || lowercaseBody.includes('vpa') || lowercaseBody.includes('gpay') || lowercaseBody.includes('phonepe') || lowercaseBody.includes('paytm')) {
    source = 'UPI';
  }

  // DETECT CATEGORY VIA DETERMINISTIC KEYWORDS
  const suggestedCategoryId = findCategoryByKeywords(merchant, body);

  return { 
    amount, 
    merchant: merchant || 'Unknown Merchant', 
    source, 
    type, 
    signature: generateSignature(body),
    suggestedCategoryId
  };
}
