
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
  SMS_PERMISSION: 'fintrack_sms_permission'
};

export const DB = {
  getTransactions: (): Transaction[] => 
    JSON.parse(localStorage.getItem(STORAGE_KEYS.TRANSACTIONS) || '[]'),
  
  saveTransactions: (txs: Transaction[]) => 
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(txs)),

  getCategories: (): Category[] => {
    const stored = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
    return stored ? JSON.parse(stored) : DEFAULT_CATEGORIES;
  },

  saveCategories: (cats: Category[]) => 
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(cats)),

  getRules: (): CategorizationRule[] => 
    JSON.parse(localStorage.getItem(STORAGE_KEYS.RULES) || '[]'),

  saveRules: (rules: CategorizationRule[]) => 
    localStorage.setItem(STORAGE_KEYS.RULES, JSON.stringify(rules)),

  getBudgets: (): Budget[] => 
    JSON.parse(localStorage.getItem(STORAGE_KEYS.BUDGETS) || '[]'),

  saveBudgets: (budgets: Budget[]) => 
    localStorage.setItem(STORAGE_KEYS.BUDGETS, JSON.stringify(budgets)),

  getAlerts: (): AlertState[] => 
    JSON.parse(localStorage.getItem(STORAGE_KEYS.ALERTS) || '[]'),

  saveAlerts: (alerts: AlertState[]) => 
    localStorage.setItem(STORAGE_KEYS.ALERTS, JSON.stringify(alerts)),

  getNotifications: (): AppNotification[] => 
    JSON.parse(localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS) || '[]'),

  saveNotifications: (notifs: AppNotification[]) => 
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifs)),

  getTheme: (): 'light' | 'dark' => 
    (localStorage.getItem(STORAGE_KEYS.THEME) as 'light' | 'dark') || 'light',

  saveTheme: (theme: 'light' | 'dark') => 
    localStorage.setItem(STORAGE_KEYS.THEME, theme),

  getSmsPermission: (): boolean => 
    localStorage.getItem(STORAGE_KEYS.SMS_PERMISSION) === 'granted',

  saveSmsPermission: (granted: boolean) => 
    localStorage.setItem(STORAGE_KEYS.SMS_PERMISSION, granted ? 'granted' : 'denied')
};
