import { TransactionSource, TransactionType } from '../types';
import { GLOBAL_KEYWORD_RULES } from '../constants';
import { parse, isValid, isAfter } from 'date-fns';

interface ParsedTransaction {
  amount: number;
  merchant: string;
  source: TransactionSource;
  type: TransactionType;
  signature: string;
  suggestedCategoryId?: string;
  reference?: string;
  accountSuffix?: string;
  bank?: string;
  transactionDate?: string;
}

/**
 * Creates a more robust unique signature for a message.
 */
function generateSignature(text: string, amount: number, merchant: string): string {
  const seed = `${text}_${amount}_${merchant}`;
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    const char = seed.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return `tx_sig_${Math.abs(hash)}_${text.length}`;
}

/**
 * Normalizes strings like "JAN" or "jan" to "Jan" for date-fns parsing.
 */
function titleCaseMonth(dateStr: string): string {
  return dateStr.replace(/\b(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)\b/gi, (match) => {
    return match.charAt(0).toUpperCase() + match.slice(1).toLowerCase();
  });
}

 function normalizeEpochMillis(ts?: number): number | undefined {
   if (!ts) return undefined;
   // If native ever sends epoch seconds, normalize it.
   if (ts > 0 && ts < 100000000000) return ts * 1000;
   return ts;
 }

function extractDate(body: string, systemTime?: number): number | undefined {
  const anchorMatch = body.match(/(?:on|dated|date[:\s])\s*([\d\-\/A-Za-z\s:]{6,20})/i);
  const searchBody = anchorMatch ? anchorMatch[0] : body;

  const patterns = [
    { regex: /(\d{1,2})-([A-Za-z]{3})-(\d{2,4})/, format: 'dd-MMM-yy' },
    { regex: /(\d{1,2})\/(\d{1,2})\/(\d{2,4})/, format: 'dd/MM/yy' },
    { regex: /(\d{1,2})-(\d{1,2})-(\d{2,4})/, format: 'dd-MM-yy' },
    { regex: /(\d{1,2})\s([A-Za-z]{3})\s(\d{2,4})/, format: 'dd MMM yy' },
    { regex: /(\d{1,2})-([A-Za-z]{3})-(\d{4})/, format: 'dd-MMM-yyyy' },
    { regex: /(\d{1,2})\/(\d{1,2})\/(\d{4})/, format: 'dd/MM/yyyy' },
    { regex: /(\d{1,2})-(\d{1,2})-(\d{4})/, format: 'dd-MM-yyyy' }
  ];

  const normalizedSystemTime = normalizeEpochMillis(systemTime);

  for (const p of patterns) {
    const match = searchBody.match(p.regex);
    if (match) {
      try {
        let dateStr = match[0];
        dateStr = titleCaseMonth(dateStr);
        
        let activeFormat = p.format;
        if (match[3].length === 4 && activeFormat.endsWith('yy')) {
            activeFormat = activeFormat.replace('yy', 'yyyy');
        }

        const parsed = parse(dateStr, activeFormat, new Date());
        if (isValid(parsed)) {
          // Preserve the time from system timestamp if available
          if (normalizedSystemTime) {
            const systemDate = new Date(normalizedSystemTime);
            const finalDate = new Date(normalizedSystemTime);
            // Only override the *date* components, keep the time from the system/provider.
            finalDate.setFullYear(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
            return finalDate.getTime();
          }
          return parsed.getTime();
        }
      } catch (e) {
        continue;
      }
    }
  }

  if (searchBody !== body) {
    const nextBody = body.replace(searchBody, '');
    if (nextBody.length > 5) return extractDate(nextBody, systemTime);
  }

  return undefined;
}

function findCategoryByKeywords(merchant: string, body: string, type: TransactionType): string | undefined {
  // Remove merchant-based auto-categorization: do not use merchant for category assignment
  const b = body.toLowerCase();

  // Only use intent-based keywords in the message body for category suggestion
  const intentCategories = ['cat_self', 'cat_family', 'cat_savings', 'cat_food', 'cat_transport', 'cat_shopping', 'cat_bills', 'cat_rent', 'cat_entertainment'];
  for (const catId of intentCategories) {
    const keywords = GLOBAL_KEYWORD_RULES[catId];
    if (keywords && keywords.some(k => b.includes(k.toLowerCase()))) {
      return catId;
    }
  }
  if (type === 'Credit') return 'cat_income';
  return undefined;
}

export function parseSms(body: string, systemTimestamp?: number): ParsedTransaction | null {
  const cleanBody = body.replace(/^\[.*?\]\s*.*?\s*:\s*/, '').trim();
  const lowercaseBody = cleanBody.toLowerCase();

  // 1. EXCLUSION FILTERS: Setup, Future Alerts, Mandates
  const exclusionKeywords = [
    'setup successfully', 
    'set up successfully',
    'been setup',
    'registration successful',
    'registered successfully',
    'linked successfully',
    'otp to',
    'verification code',
    'will be deducted',    // Future intent
    'will be debited',     // Future intent
    'scheduled for',       // Future intent
    'maintain balance',    // Mandate setup instructions
    'e-mandate setup',
    'autopay mandate',
    'mandate umn'
  ];

  const isExclusion = exclusionKeywords.some(k => lowercaseBody.includes(k));
  
  // Basic check for transaction indicators
  const debitKeywords = [
    'debited', 'spent', 'paid', 'sent', 'transfer', 'txn of', 'deducted', 
    'purchase', 'paying', 'withdrawn', 'dr to', 'payment of', 'used at'
  ];
  const creditKeywords = [
    'credited', 'received', 'deposited', 'added to', 'refund', 'reversal', 
    'cr to', 'incoming'
  ];

  const hasDebit = debitKeywords.some(k => lowercaseBody.includes(k));
  const hasCredit = creditKeywords.some(k => lowercaseBody.includes(k));

  // If it's an exclusion keyword and it's NOT an actual debit (future tense vs past tense)
  // Most mandate setup messages are exclusions unless they explicitly say "debited"
  if (isExclusion && !lowercaseBody.includes('debited') && !lowercaseBody.includes('credited')) {
    return null;
  }

  if (!hasDebit && !hasCredit) return null;

  const type: TransactionType = hasCredit ? 'Credit' : 'Debit';

  // Amount extraction
  let amountMatch = cleanBody.match(/(?:RS|INR|₹|Rs\.?)(?::|\s)?\s?([\d,]+(?:\.\d{1,2})?)/i);
  if (!amountMatch) {
    amountMatch = cleanBody.match(/(?:debited|credited|deducted|spent|received|paid|withdrawn|sent)\s+(?:by|of|for|rs\.?|inr|₹)?(?::|\s)?\s?([\d,]+(?:\.\d{1,2})?)/i);
  }

  if (!amountMatch) return null;
  const amountStr = amountMatch[1].replace(/,/g, '');
  const amount = parseFloat(amountStr);
  if (isNaN(amount) || amount <= 0) return null;

  // Final check for future dates based on provider/system timestamp.
  // This avoids time/date drift from parsing the SMS body (which can default to 00:00).
  if (systemTimestamp && isAfter(new Date(systemTimestamp), new Date(Date.now() + 86400000))) {
    return null;
  }

  // Merchant extraction logic
  let merchant = 'Unknown';
  if (type === 'Debit') {
    const upiMatch = cleanBody.match(/(?:to|at|transfer to|trf to|used at|sent to|by)\s+([^.\n\r]{2,40}?)(?:\s+(on|at|ref|vpa|from|date|using|via|link|for|avl|bal)|\s+\d{1,2}\/\d{1,2}|\s+\d{1,2}-\d{1,2}|$)/i);
    const infoMatch = cleanBody.match(/Info:\s*([^.\n\r]{2,40}?)(?:\.|:|$|Avl|Bal)/i);
    merchant = (upiMatch?.[1] || infoMatch?.[1] || 'Unknown').trim();
  } else {
    const fromMatch = cleanBody.match(/(?:from|by)\s+([^.\n\r]{2,40}?)(?:\s+(on|at|ref|to|date|via|avl|bal)|\s+\d{1,2}\/\d{1,2}|$)/i);
    merchant = (fromMatch?.[1] || 'Income Source').trim();
  }

  merchant = merchant
    .split(/\s(refno|ref|on|at|date|if|using|a\/c|acct|via|vpa|linked|avl|bal|for|through)\b/i)[0]
    .replace(/[^\w\s\-/]/gi, ' ')
    .trim();
    
  if (merchant.length > 50) merchant = merchant.substring(0, 50).trim();
  if (!merchant || merchant.toLowerCase() === 'rs' || merchant.toLowerCase() === 'inr') merchant = 'Unknown Merchant';

  let source: TransactionSource = 'Bank';
  if (lowercaseBody.includes('upi') || lowercaseBody.includes('vpa') || lowercaseBody.includes('gpay') || lowercaseBody.includes('paytm') || lowercaseBody.includes('phonepe')) {
    source = 'UPI';
  }
  
  const hdfc = /hdfc\s*bank/i.test(cleanBody);
  const ref = cleanBody.match(/\b(?:upi\s+transaction\s+reference\s+no\.?|ref(?:erence)?(?:\s*(?:no|number))?\.?)\s*[:#-]?\s*(\d{8,})\b/i)?.[1];
  const accountSuffix = cleanBody.match(/(?:a\/c|account)\s*(?:ending|no\.?|number)?\s*[*xX\s-]*(\d{4})\b/i)?.[1];
  const dateMatch = cleanBody.match(/\bon\s+(\d{1,2})[\/-](\d{1,2})[\/-](\d{2}|\d{4})\b/i);
  const transactionDate = dateMatch ? `${dateMatch[3].length === 2 ? '20' + dateMatch[3] : dateMatch[3]}-${dateMatch[2].padStart(2, '0')}-${dateMatch[1].padStart(2, '0')}` : undefined;
  const hdfcRecipient = hdfc ? cleanBody.match(/\bto\s+([^\r\n]+?)(?=\s+on\s+\d|\r?\n|$)/i)?.[1]?.trim() : undefined;
  if (hdfcRecipient) merchant = hdfcRecipient;
  return { 
    amount, 
    merchant, 
    source, 
    type, 
    signature: generateSignature(cleanBody, amount, merchant),
    suggestedCategoryId: findCategoryByKeywords(merchant, cleanBody, type),
    reference: ref, accountSuffix, transactionDate, bank: hdfc ? 'HDFC' : undefined
  };
}
