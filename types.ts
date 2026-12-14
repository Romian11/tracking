
export type TransactionSource = 'UPI' | 'Bank' | 'Cash';
export type TransactionType = 'Debit' | 'Credit';

export interface AlertProvenance {
  channel: 'sms' | 'email';
  sourceId: string;
  receivedAt: number;
}

export interface TransactionCandidate {
  amount: number;
  merchant: string;
  source: TransactionSource;
  type: TransactionType;
  receivedAt: number;
  transactionDate?: string;
  reference?: string;
  accountSuffix?: string;
  bank?: string;
  alert: AlertProvenance;
  signature?: string;
  suggestedCategoryId?: string;
  rawSms?: string;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  parentId?: string; // Optional parent category ID for subcategories
}

export interface Budget {
  categoryId: string;
  weeklyLimit?: number;
  monthlyLimit?: number;
}

export interface Transaction {
  id: string;
  amount: number;
  timestamp: number;
  merchant: string;
  categoryId: string | null;
  source: TransactionSource;
  type: TransactionType;
  rawSms?: string;
  isExcluded?: boolean;
  isSeen?: boolean; // Track if the user has viewed this transaction in history
  movedToNextMonth?: boolean; // For end-of-month income handling
  customName?: string; // User-edited transaction name
  signature?: string;
  transactionDate?: string;
  reference?: string;
  accountSuffix?: string;
  bank?: string;
  alerts?: AlertProvenance[];
}

export interface CategorizationRule {
  merchantName: string;
  categoryId: string;
}

export interface AlertState {
  categoryId: string;
  period: 'week' | 'month';
  threshold: 80 | 100;
  periodId: string; // e.g., "2023-W42" or "2023-10"
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  timestamp: number;
  read: boolean;
}
