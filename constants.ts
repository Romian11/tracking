
import { Category } from './types';

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat_income', name: 'Income', icon: '💰', color: '#10b981' },
  { id: 'cat_savings', name: 'Savings', icon: '🏦', color: '#0d9488' },
  { id: 'cat_food', name: 'Food', icon: '🍕', color: '#ef4444' },
  { id: 'cat_transport', name: 'Transport', icon: '🚗', color: '#3b82f6' },
  { id: 'cat_rent', name: 'Rent', icon: '🏠', color: '#8b5cf6' },
  { id: 'cat_shopping', name: 'Shopping', icon: '🛍️', color: '#ec4899' },
  { id: 'cat_bills', name: 'Bills', icon: '📄', color: '#f59e0b' },
  { id: 'cat_finance', name: 'Finance', icon: '🏛️', color: '#6366f1' },
  { id: 'cat_others', name: 'Others', icon: '📦', color: '#64748b' },
];

export const UNCATEGORIZED_ID = 'uncategorized';

/**
 * DETERMINISTIC GLOBAL KEYWORD RULES
 */
export const GLOBAL_KEYWORD_RULES: Record<string, string[]> = {
  cat_income: [
    'salary', 'payroll', 'stipend', 'pension', 'bonus', 'refund', 
    'cashback', 'reversal', 'interest credited', 'divident'
  ],
  cat_savings: [
    'lic', 'fixed deposit', 'fd', 'mutual fund', 'investment', 'nps', 
    'ppf', 'rd', 'provident fund', 'pf', 'sip', 'insurance premium', 'policy'
  ],
  cat_food: [
    'zomato', 'swiggy', 'eatclub', 'box8', 'fasos', 'behrouz',
    'restaur', 'restaurant', 'restro', 'dhaba', 'hotel', 'cafe',
    'canteen', 'mess', 'tiffin', 'bistro', 'food', 'eat', 'dine',
    'burger', 'pizza', 'domino', 'lapino', 'kfc', 'mcd', 'mcdonald',
    'subway', 'starbucks', 'ccd', 'barista', 'dunkin',
    'haldiram', 'bikaner', 'wow momo', 'momo', 'chaat',
    'sweet', 'sweets', 'mithai', 'bakery', 'bake', 'cake', 'pastry',
    'zepto', 'blinkit', 'instamart', 'bigbasket', 'bbnow', 'juice'
  ],
  cat_transport: [
    'uber', 'ola', 'rapido', 'auto', 'rickshaw', 'cab', 'taxi',
    'bus', 'volvo', 'ksrtc', 'tsrtc', 'bm tc', 'mtc',
    'irctc', 'railway', 'train', 'metro', 'dmrc',
    'indigo', 'air india', 'akasa', 'vistara', 'spicejet', 'airway', 'airport',
    'petrol', 'diesel', 'fuel', 'shell', 'hpcl', 'bpcl', 'iocl',
    'parking', 'park+', 'fastag', 'toll'
  ],
  cat_shopping: [
    'zudio', 'pantaloons', 'lifestyle', 'shoppers', 'max',
    'zara', 'hm', 'h&m', 'westside', 'trends', 'reliance trends',
    'amazon', 'flipkart', 'myntra', 'ajio', 'meesho', 'snapdeal',
    'dmart', 'reliance', 'reliance smart', 'more', 'spencer',
    'mall', 'store', 'mart', 'supermarket',
    'croma', 'reliance digital', 'poorvika', 'sangeetha', 'apple',
    'samsung', 'oneplus', 'mi store', 'saree'
  ],
  cat_bills: [
    'airtel', 'jio', 'vodafone', 'idea', 'vi', 'bsnl',
    'electricity', 'power', 'bescom', 'hescom', 'gescom', 'tneb',
    'water', 'bwssb', 'jal board', 'gas', 'lpg', 'indane', 'bharat gas', 'hp gas',
    'broadband', 'fiber', 'wifi', 'act fibernet', 'jio fiber',
    'tatasky', 'dth', 'dish tv', 'sun direct', 'insurance', 'premium', 'policy'
  ],
  cat_finance: [
    'income tax', 'gst payment', 'tds', 'processing fee', 'late fee', 'penalty', 
    'mutual fund', 'stocks', 'brokerage', 'demat', 'emi payment', 'loan disbursement'
  ]
};
