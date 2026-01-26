
import { Category } from './types';

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat_food', name: 'Food', icon: '🍕', color: '#ef4444' },
  { id: 'cat_transport', name: 'Transport', icon: '🚗', color: '#3b82f6' },
  { id: 'cat_rent', name: 'Rent', icon: '🏠', color: '#8b5cf6' },
  { id: 'cat_shopping', name: 'Shopping', icon: '🛍️', color: '#ec4899' },
  { id: 'cat_bills', name: 'Bills', icon: '📄', color: '#f59e0b' },
  { id: 'cat_finance', name: 'Finance', icon: '💰', color: '#10b981' },
  { id: 'cat_others', name: 'Others', icon: '📦', color: '#64748b' },
];

export const UNCATEGORIZED_ID = 'uncategorized';

/**
 * DETERMINISTIC GLOBAL KEYWORD RULES
 * Strict substring matching only (lowercase).
 * Optimized for Indian UPI / bank SMS formats.
 */
export const GLOBAL_KEYWORD_RULES: Record<string, string[]> = {

  cat_food: [
    // Food delivery & dining
    'zomato', 'swiggy', 'eatclub', 'box8', 'fasos', 'behrouz',
    'restaur', 'restaurant', 'restro', 'dhaba', 'hotel', 'cafe',
    'canteen', 'mess', 'tiffin', 'bistro', 'food', 'eat', 'dine',

    // Fast food & brands
    'burger', 'pizza', 'domino', 'lapino', 'kfc', 'mcd', 'mcdonald',
    'subway', 'starbucks', 'ccd', 'barista', 'dunkin',
    'haldiram', 'bikaner', 'wow momo', 'momo', 'chaat',

    // Sweets & bakery
    'sweet', 'sweets', 'mithai', 'bakery', 'bake', 'cake', 'pastry',

    // Grocery / quick food
    'zepto', 'blinkit', 'instamart', 'bigbasket', 'bbnow',

    // College / office
    'canteen', 'food court', 'cafeteria'
  ],

  cat_transport: [
    // Ride & commute
    'uber', 'ola', 'rapido', 'auto', 'rickshaw', 'cab', 'taxi',
    'bus', 'volvo', 'ksrtc', 'tsrtc', 'bm tc', 'mtc',

    // Rail & air
    'irctc', 'railway', 'train', 'metro', 'dmrc',
    'indigo', 'air india', 'akasa', 'vistara', 'spicejet', 'airway', 'airport',

    // Fuel & parking
    'petrol', 'diesel', 'fuel', 'shell', 'hpcl', 'bpcl', 'iocl',
    'parking', 'park+', 'fastag', 'toll',

    // Vehicle services
    'service station', 'garage', 'workshop'
  ],

  cat_shopping: [
    // Fashion & retail
    'zudio', 'pantaloons', 'lifestyle', 'shoppers', 'max',
    'zara', 'hm', 'h&m', 'westside', 'trends', 'reliance trends',

    // E-commerce
    'amazon', 'flipkart', 'myntra', 'ajio', 'meesho', 'snapdeal',

    // Daily shopping
    'dmart', 'reliance', 'reliance smart', 'more', 'spencer',
    'mall', 'store', 'mart', 'supermarket',

    // Electronics
    'croma', 'reliance digital', 'poorvika', 'sangeetha', 'apple',
    'samsung', 'oneplus', 'mi store',

    // Local / custom
    'saree', 'sarees', 'swaraj saree', 'cloth', 'clothing'
  ],

  cat_bills: [
    // Telecom
    'airtel', 'jio', 'vodafone', 'idea', 'vi', 'bsnl',

    // Utilities
    'electricity', 'power', 'bescom', 'hescom', 'gescom', 'tneb',
    'water', 'bwssb', 'jal board',
    'gas', 'lpg', 'indane', 'bharat gas', 'hp gas',

    // Internet / TV
    'broadband', 'fiber', 'wifi', 'act fibernet', 'jio fiber',
    'tatasky', 'dth', 'dish tv', 'sun direct',

    // Insurance (regular bills)
    'insurance', 'premium', 'policy'
  ],

  cat_fixed: [
    // Rent & housing
    'rent', 'house rent', 'lease', 'advance',

    // Salary / income (fixed)
    'salary', 'payroll', 'stipend',

    // Loans & EMIs
    'emi', 'loan', 'home loan', 'car loan', 'education loan',
    'mortgage',

    // Subscriptions (fixed recurring)
    'subscription', 'netflix', 'prime', 'amazon prime',
    'hotstar', 'spotify', 'youtube premium', 'apple music',
    'google one'
  ],

  cat_savings: [
    // Banking & deposits
    'fd ', 'fixed deposit', 'rd ', 'recurring deposit',
    'savings', 'deposit',

    // Investments
    'mutual fund', 'mf ', 'sip ', 'investment', 'equity', 'stocks',
    'share', 'nps', 'ppf', 'epf',

    // Platforms
    'groww', 'zerodha', 'kite', 'upstox', 'angel one',
    'indmoney', 'kuvera', 'coin',

    // Gold / safe assets
    'digital gold', 'sovereign gold', 'sgb'
  ],

  cat_finance: [
    // Earnings & adjustments
    'interest', 'dividend', 'income', 'profit',

    // Taxes & charges
    'tax', 'gst', 'tds', 'fee', 'charges',

    // Rewards
    'cashback', 'reward', 'points', 'bonus',

    // Bank related
    'bank', 'credit card', 'debit card', 'statement'
  ]
};
