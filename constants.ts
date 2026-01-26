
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
 * Maps substrings to category IDs. No AI, just strict string matching.
 * Optimized for the Indian financial ecosystem (UPI/SMS).
 */
export const GLOBAL_KEYWORD_RULES: Record<string, string[]> = {
  cat_food: [
    'zomato', 'swiggy', 'eatfit', 'faasos', 'behrouz', 'ovenstory', 'zepto', 'blinkit', 'instamart', 'bigbasket',
    'restaur', 'cafe', 'bake', 'sweets', 'hotel', 'dhaba', 'food', 'eat', 'burger', 'pizza', 'starbucks', 
    'mcdonald', 'kfc', 'domino', 'subway', 'chai', 'coffee', 'canteen', 'dining', 'pub', 'bar', 'brewery',
    'haldiram', 'bikanervala', 'recharge', 'biryani', 'kitchen', 'pantry', 'grocery', 'fruit', 'vegetable'
  ],
  cat_transport: [
    'irctc', 'uber', 'ola', 'rapido', 'metro', 'railway', 'petrol', 'fuel', 'shell', 'hpcl', 'bpcl', 'iocl', 
    'fastag', 'parking', 'indigo', 'airway', 'vistara', 'airindia', 'spicejet', 'akasa', 'makemytrip', 
    'goibibo', 'easemytrip', 'redbus', 'abhibus', 'toll', 'bridge', 'taxi', 'auto', 'driver', 'garage', 
    'service center', 'puncture', 'tyre', 'ev charge'
  ],
  cat_shopping: [
    'zudio', 'pantaloons', 'amazon', 'flipkart', 'myntra', 'max', 'lifestyle', 'zara', 'hm', 'decathlon', 
    'shoppers', 'dmart', 'reliance', 'mall', 'ajio', 'tata cliq', 'meesho', 'nykaa', 'purple', 'westside',
    'unstop', 'lenskart', 'titan', 'fastrack', 'adidas', 'nike', 'puma', 'skechers', 'electronics', 
    'croma', 'vijay sales', 'reliance digital', 'apple', 'samsung', 'mobile', 'laptop', 'fashion',
    'cloth', 'wear', 'jewel', 'gift', 'toy', 'book', 'stationery'
  ],
  cat_bills: [
    'airtel', 'jio', 'vodafone', 'vi', 'bescom', 'electricity', 'water', 'gas', 'broadband', 'insurance', 
    'lic', 'premium', 'tata sky', 'dish tv', 'dth', 'recharge', 'bill', 'utility', 'maintenance', 'rent',
    'society', 'hathway', 'act fibernet', 'excitel', 'bsnl', 'mseb', 'uppcl', 'cesc', 'adani', 'torrent',
    'netflix', 'hotstar', 'prime video', 'sony liv', 'spotify', 'youtube premium'
  ],
  cat_finance: [
    'zerodha', 'groww', 'mutual', 'fund', 'dividend', 'interest', 'tax', 'income', 'salary', 'cashback', 
    'upstox', 'angel', 'etmoney', 'kuvera', 'smallcase', 'sip', 'investment', 'stock', 'share', 'penalty', 
    'charges', 'gst', 'income tax', 'tds', 'atm', 'withdrawal', 'transfer', 'credit card', 'hdfc', 'icici',
    'sbi', 'axis', 'kotak', 'idfc', 'standard chartered', 'hsbc', 'loan', 'emi'
  ],
  cat_others: [
    'pharmacy', 'apollo', 'pharmeasy', 'medplus', 'hospital', 'clinic', 'doctor', 'lab', 'diagnostics',
    'cinema', 'pvr', 'inox', 'bookmyshow', 'ticket', 'salon', 'parlor', 'spa', 'gym', 'fitness', 'cult.fit',
    'laundry', 'urban company', 'cleaning', 'courier', 'bluedart', 'delhivery', 'post office'
  ]
};
