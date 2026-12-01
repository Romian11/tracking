
import { Transaction, Category, CategorizationRule, Budget, AlertState, AppNotification } from '../types';
import { DEFAULT_CATEGORIES } from '../constants';

const STORAGE_KEYS = {
  TRANSACTIONS: 'fintrack_transactions',
  CATEGORIES: 'fintrack_categories',
  RULES: 'fintrack_rules',
  BUDGETS: 'fintrack_budgets',
  ALERTS: 'fintrack_alerts',
  NOTIFICATIONS: 'fintrack_notifications',
  THEME: 'fintrack_theme',
  SMS_PERMISSION: 'fintrack_sms_permission',
  INCLUDE_SAVINGS: 'fintrack_include_savings'
};

const logOp = (op: string, key: string, data?: any) => {
  if (import.meta.env.DEV) {
    console.debug(`[DB] ${op} - ${key}`, data ? `(Size: ${JSON.stringify(data).length} bytes)` : '');
  }
};

export const DB = {
  getTransactions: (): Transaction[] => {
    logOp('READ', STORAGE_KEYS.TRANSACTIONS);
    const raw = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS) || '[]';
    const parsed = JSON.parse(raw);
    if (import.meta.env.DEV) {
      parsed.forEach((tx: any, i: number) => {
        if (typeof tx.timestamp === 'string') {
          console.warn(`[DB] Transaction ${i} timestamp is string: ${tx.timestamp}`);
        } else {
          console.log(`[DB] Transaction ${i} timestamp: ${tx.timestamp} (${new Date(tx.timestamp).toISOString()})`);
        }
      });
    }
    return parsed;
  },
  
  saveTransactions: (txs: Transaction[]) => {
    logOp('WRITE', STORAGE_KEYS.TRANSACTIONS, txs);
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(txs));
  },

  getCategories: (): Category[] => {
    logOp('READ', STORAGE_KEYS.CATEGORIES);
    const stored = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
    return stored ? JSON.parse(stored) : DEFAULT_CATEGORIES;
  },

  saveCategories: (cats: Category[]) => {
    logOp('WRITE', STORAGE_KEYS.CATEGORIES, cats);
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(cats));
  },

  getRules: (): CategorizationRule[] => {
    logOp('READ', STORAGE_KEYS.RULES);
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.RULES) || '[]');
  },

  saveRules: (rules: CategorizationRule[]) => {
    logOp('WRITE', STORAGE_KEYS.RULES, rules);
    localStorage.setItem(STORAGE_KEYS.RULES, JSON.stringify(rules));
  },

  getBudgets: (): Budget[] => {
    logOp('READ', STORAGE_KEYS.BUDGETS);
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.BUDGETS) || '[]');
  },

  saveBudgets: (budgets: Budget[]) => {
    logOp('WRITE', STORAGE_KEYS.BUDGETS, budgets);
    localStorage.setItem(STORAGE_KEYS.BUDGETS, JSON.stringify(budgets));
  },

  getAlerts: (): AlertState[] => {
    logOp('READ', STORAGE_KEYS.ALERTS);
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.ALERTS) || '[]');
  },

  saveAlerts: (alerts: AlertState[]) => {
    logOp('WRITE', STORAGE_KEYS.ALERTS, alerts);
    localStorage.setItem(STORAGE_KEYS.ALERTS, JSON.stringify(alerts));
  },

  getNotifications: (): AppNotification[] => {
    logOp('READ', STORAGE_KEYS.NOTIFICATIONS);
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS) || '[]');
  },

  saveNotifications: (notifs: AppNotification[]) => {
    logOp('WRITE', STORAGE_KEYS.NOTIFICATIONS, notifs);
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifs));
  },

  getTheme: (): 'light' | 'dark' => {
    const val = (localStorage.getItem(STORAGE_KEYS.THEME) as 'light' | 'dark') || 'light';
    logOp('READ_THEME', STORAGE_KEYS.THEME, val);
    return val;
  },

  saveTheme: (theme: 'light' | 'dark') => {
    logOp('WRITE_THEME', STORAGE_KEYS.THEME, theme);
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
  },

  getSmsPermission: (): boolean => {
    const val = localStorage.getItem(STORAGE_KEYS.SMS_PERMISSION) === 'granted';
    logOp('READ_PERM', STORAGE_KEYS.SMS_PERMISSION, val);
    return val;
  },

  saveSmsPermission: (granted: boolean) => {
    logOp('WRITE_PERM', STORAGE_KEYS.SMS_PERMISSION, granted);
    localStorage.setItem(STORAGE_KEYS.SMS_PERMISSION, granted ? 'granted' : 'denied');
  },

  getIncludeSavings: (): boolean => {
    return localStorage.getItem(STORAGE_KEYS.INCLUDE_SAVINGS) === 'true';
  },

  saveIncludeSavings: (include: boolean) => {
    localStorage.setItem(STORAGE_KEYS.INCLUDE_SAVINGS, include ? 'true' : 'false');
  }
};
