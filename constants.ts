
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
  { id: 'cat_entertainment', name: 'Entertainment', icon: '🎬', color: '#d946ef' },
  { id: 'cat_others', name: 'Others', icon: '📦', color: '#64748b' },
];

export const UNCATEGORIZED_ID = 'uncategorized';

/**
 * DETERMINISTIC GLOBAL KEYWORD RULES
 * Strict substring matching (lowercase).
 * Optimized for Indian bank / UPI / card SMS.
 */
export const GLOBAL_KEYWORD_RULES: Record<string, string[]> = {

  cat_income: [
    // Salary & regular income
    'salary', 'payroll', 'stipend', 'pension',

    // Bonuses & incentives
    'bonus', 'incentive', 'gratuity',

    // Refunds & reversals
    'refund', 'reversed', 'reversal', 'chargeback',

    // Cashback & rewards
    'cashback', 'reward', 'rewards', 'points credited',

    // Interest & dividends
    'interest credited', 'interest paid',
    'dividend', 'divident',

    // Misc income
    'credited to your account', 'cr amount', 'income'
  ],

  cat_savings: [
    // Insurance & LIC
    'lic', 'life insurance', 'insurance premium', 'policy',

    // Deposits
    'fixed deposit', 'fd', 'recurring deposit', 'rd',
    'term deposit',

    // Funds & investments
    'mutual fund', 'mf', 'investment', 'sip',
    'equity investment', 'autopay', 'mandate',

    // Government schemes
    'ppf', 'nps', 'epf', 'provident fund', 'pf',

    // Platforms
    'groww', 'zerodha', 'upstox', 'angel one',
    'kuvera', 'indmoney', 'coin',

    // Long-term savings
    'retirement', 'wealth'
  ],

  cat_food: [
    // Food delivery
    'zomato', 'swiggy', 'eatclub', 'box8', 'fasos', 'behrouz',
    'instamart', 'bbnow',

    // Restaurants & dining
    'restaur', 'restaurant', 'restro', 'dhaba', 'hotel',
    'cafe', 'bistro', 'canteen', 'mess', 'tiffin',

    // Generic food terms
    'food', 'eat', 'dine', 'meal', 'lunch', 'dinner', 'breakfast',

    // Fast food chains
    'burger', 'pizza', 'domino', 'lapino', 'kfc',
    'mcd', 'mcdonald', 'subway',"sagar ratna", 'la pinoz',

    // Coffee & beverages
    'starbucks', 'ccd', 'barista', 'dunkin', 'tea', 'coffee', 'juice',

    // Indian snacks & sweets
    'haldiram', 'bikaner', 'chaat', 'momo', 'wow momo',
    'sweet', 'sweets', 'mithai',

    // Bakery
    'bakery', 'bake', 'cake', 'pastry',

    // Grocery quick-commerce (food focused)
    'zepto', 'blinkit', 'bigbasket'
  ],

  cat_transport: [
    // Cabs & autos
    'uber', 'ola', 'rapido', 'auto', 'rickshaw', 'cab', 'taxi',

    // Buses
    'bus', 'volvo', 'ksrtc', 'tsrtc', 'bm tc', 'mtc',

    // Rail & metro
    'irctc', 'railway', 'train', 'metro', 'dmrc',

    // Flights
    'indigo', 'air india', 'akasa', 'vistara', 'spicejet',
    'airway', 'airport',

    // Fuel
    'petrol', 'diesel', 'fuel', 'shell', 'hpcl', 'bpcl', 'iocl',

    // Tolls & parking
    'parking', 'park+', 'fastag', 'toll',

    // Vehicle services
    'service station', 'garage', 'workshop'
  ],

  cat_shopping: [
    // Fashion brands
    'zudio', 'pantaloons', 'lifestyle', 'shoppers',
    'max', 'zara', 'hm', 'h&m', 'westside', 'trends',

    // E-commerce
    'amazon', 'flipkart', 'myntra', 'ajio', 'meesho', 'snapdeal',

    // Supermarkets
    'dmart', 'reliance', 'reliance smart', 'more', 'spencer',
    'mall', 'store', 'mart', 'supermarket',

    // Electronics
    'croma', 'reliance digital', 'poorvika', 'sangeetha',
    'apple', 'samsung', 'oneplus', 'mi store',

    // Apparel / local
    'saree', 'sarees', 'clothing', 'fashion', 'apparel'
  ],

  cat_bills: [
    // Mobile & telecom
    'airtel', 'jio', 'vodafone', 'idea', 'vi', 'bsnl','recharge',

    // Electricity & water
    'electricity', 'power', 'bescom', 'hescom', 'gescom', 'tneb',
    'water', 'bwssb', 'jal board',"urban company",

    // Gas
    'gas', 'lpg', 'indane', 'bharat gas', 'hp gas','mygate',

    // Internet & TV
    'broadband', 'fiber', 'wifi', 'act fibernet', 'jio fiber',
    'tatasky', 'dth', 'dish tv', 'sun direct',

    // Subscriptions
    'netflix', 'prime', 'amazon prime', 'hotstar',
    'spotify', 'youtube', 'youtube premium', 'youtuegoogle',

    // Insurance (recurring)
    'insurance', 'premium', 'policy','udemy',
  ],

  cat_finance: [
    // Taxes
    'income tax', 'gst', 'gst payment', 'tds',

    // Fees & penalties
    'processing fee', 'late fee', 'penalty', 'charges',

    // Loans & EMIs
    'emi payment', 'loan payment', 'loan disbursement',
    'home loan', 'car loan', 'education loan',
    'autopay execution', 'mandate payment',

    // Investments & trading
    'mutual fund', 'stocks', 'equity', 'brokerage', 'demat',

    // Platforms
    'groww', 'zerodha', 'upstox', 'angel one',

    // Bank terms
    'credit card', 'debit card', 'bank charges'
  ],

  cat_entertainment: [
    // Movies & Cinema
    'pvr', 'inox', 'cinepolis', 'bookmyshow', 'bms', 'carnival cinema',
    'movie', 'cinema', 'theatre', 'multiplex','pvr', 'inox',

    // Events & Concerts
    'insider', 'paytm insider', 'event', 'concert', 'ticket',

    // Gaming
    'steam', 'playstation', 'xbox', 'nintendo', 'epic games',
    'riot games', 'ubisoft', 'game', 'gaming', 'smaaash',
    'timezone', 'amoeba', 'playzone',

    // Leisure
    'bowling', 'snooker', 'billiards', 'club', 'resort', 'amusement'
  ]
};
