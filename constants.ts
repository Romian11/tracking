
import { Category } from './types';

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat_income', name: 'Income', icon: '💰', color: '#10b981' },
  { id: 'cat_savings', name: 'Savings', icon: '🏦', color: '#0d9488' },
  { id: 'cat_self', name: 'Self', icon: '👤', color: '#6366f1' },
  { id: 'cat_family', name: 'Family', icon: '👨‍👩‍👧‍👦', color: '#a855f7' },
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
  // ======================
  // SELF (PERSONAL TRANSFERS / SELF SPEND)
  // ======================
  cat_self: [
    'self transfer', 'to self', 'own account',
    'personal', 'my account', 'self a/c'
  ],
  // ======================
  // FINANCE (ALL INSTRUMENTS & PLATFORMS)
  // ======================
  cat_finance: [
    // LIC & Insurance
    'lic', 'life insurance',
    'insurance', 'insurance premium', 'policy',

    // Investment instruments
    'mutual fund', 'mf',
    'investment', 'sip',
    'equity investment',
    'stocks', 'equity',
    'brokerage', 'demat',

    // Government & retirement instruments
    'ppf', 'nps', 'epf',
    'provident fund', 'pf',

    // Investment platforms
    'groww', 'zerodha', 'upstox',
    'angel one', 'kuvera',
    'indmoney', 'coin',"IccI Groww Autopay",

    // Taxes
    'income tax', 'gst',
    'gst payment', 'tds',

    // Loans & EMIs
    'emi payment', 'loan payment',
    'loan disbursement',
    'home loan', 'car loan',
    'education loan',

    // Mandates & autopay
    'autopay execution', 'mandate payment',

    // Fees & penalties
    'processing fee', 'late fee',
    'penalty', 'charges',

    // Banking terms
    'credit card', 'debit card',
    'bank charges'
  ],
  // ======================
  // INCOME
  // ======================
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

    // Generic income indicators
    'credited to your account', 'cr amount', 'income'
  ],

  // ======================
  // FOOD
  // ======================
  cat_food: [
    // Food delivery
    'zomato', 'swiggy', 'eatclub', 'box8',
    'fasos', 'behrouz', 'instamart', 'bbnow',

    // Restaurants & dining
    'restaur', 'restaurant', 'restro', 'dhaba',
    'hotel', 'cafe', 'bistro', 'canteen',
    'mess', 'tiffin','naturals',

    // Generic food terms
    'food', 'eat', 'dine', 'meal',
    'lunch', 'dinner', 'breakfast', 'dosa',

    // Fast food chains
    'burger', 'pizza', 'domino', 'lapino',
    'la pinoz', 'kfc', 'mcd', 'mcdonald',
    'subway', 'sagar ratna',

    // Coffee & beverages
    'starbucks', 'ccd', 'barista',
    'dunkin', 'tea', 'coffee', 'juice',

    // Indian snacks & sweets
    'haldiram', 'bikaner', 'chaat',
    'momo', 'wow momo',
    'sweet', 'sweets', 'mithai',

    // Bakery
    'bakery', 'bake', 'cake', 'pastry',

    // Grocery / quick commerce (food-heavy)
    'zepto', 'blinkit', 'bigbasket'
  ],
  // ======================
  // FAMILY (DEPENDENTS / FAMILY SPEND)
  // ======================
  cat_family: [
    'family', 'wife', 'husband', 'son', 'daughter',
    'mom', 'dad', 'mother', 'father', 'parents',
    'papa', 'mummy', 'wedding', 'marriage', 'anniversary'
  ],
  // ======================
  // TRANSPORT
  // ======================
  cat_transport: [
    // Cabs & autos
    'uber', 'ola', 'rapido',
    'rickshaw', 'cab', 'taxi',

    // Buses
    'bus', 'volvo', 'ksrtc',
    'tsrtc', 'bm tc', 'mtc',

    // Rail & metro
    'irctc', 'railway', 'train',
    'metro', 'dmrc',

    // Flights
    'indigo', 'air india', 'akasa',
    'vistara', 'spicejet',
    'airway', 'airport',

    // Fuel
    'petrol', 'diesel', 'fuel',
    'shell', 'hpcl', 'bpcl', 'iocl',

    // Tolls & parking
    'parking', 'park+', 'fastag', 'toll',

    // Vehicle services
    'service station', 'garage', 'workshop'
  ],

  // ======================
  // SHOPPING
  // ======================
  cat_shopping: [
    // Fashion brands
    'zudio', 'pantaloons', 'lifestyle',
    'shoppers', 'max', 'zara',
    'hm', 'h&m', 'westside', 'trends',

    // E-commerce
    'amazon', 'flipkart', 'myntra',
    'ajio', 'meesho', 'snapdeal',

    // Supermarkets
    'dmart', 'reliance',
    'reliance smart', 'more',
    'spencer', 'mall', 'store',
    'mart', 'supermarket',

    // Electronics
    'croma', 'reliance digital',
    'poorvika', 'sangeetha',
    'apple', 'samsung',
    'oneplus', 'mi store',

    // Apparel / local
    'saree', 'sarees',
    'clothing', 'fashion', 'apparel'
  ],

  // ======================
  // BILLS & SUBSCRIPTIONS
  // ======================
  cat_bills: [
    // Mobile & telecom
    'airtel', 'jio', 'vodafone',
    'idea', 'vi', 'bsnl', 'recharge',

    // Electricity & water
    'electricity', 'power',
    'bescom', 'hescom', 'gescom', 'tneb',
    'water', 'bwssb', 'jal board','urban company',

    // Gas & housing utilities
    'gas', 'lpg', 'indane',
    'bharat gas', 'hp gas',
    'mygate',

    // Internet & TV
    'broadband', 'fiber', 'wifi',
    'act fibernet', 'jio fiber',
    'tatasky', 'dth',
    'dish tv', 'sun direct',

    // Digital subscriptions
    'netflix', 'amazon prime', 'prime',
    'hotstar', 'spotify',
    'youtube', 'youtube premium',
    'youtuegoogle',

    // Learning subscriptions
    'udemy'
  ],

  // ======================
  // ENTERTAINMENT
  // ======================
  cat_entertainment: [
    // Movies & cinemas
    'pvr', 'inox', 'cinepolis',
    'bookmyshow', 'bms',
    'carnival cinema',
    'movie', 'cinema',
    'theatre', 'multiplex',

    // Events & concerts
    'insider', 'paytm insider',
    'event', 'concert', 'ticket',

    // Gaming
    'steam', 'playstation', 'xbox',
    'nintendo', 'epic games',
    'riot games', 'ubisoft',
    'game', 'gaming',

    // Leisure & fun
    'smaaash', 'timezone',
    'amoeba', 'playzone',
    'bowling', 'snooker',
    'billiards', 'club',
    'resort', 'amusement',
    'entertainment'
  ],
  // ======================
  // SAVINGS (INTENT ONLY)
  // ======================
  cat_savings: [
    // Pure saving intent (not instruments, not platforms)
    'saving', 'savings',
    'retirement', 'wealth',
    'future fund',
    'emergency fund','fd',
  ],
};
