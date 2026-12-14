
import { format } from 'date-fns';
import {subDays} from 'date-fns/subDays';
import {startOfMonth} from 'date-fns/startOfMonth';
import {startOfWeek} from 'date-fns/startOfWeek';
import React, { useState, useEffect, useCallback, useLayoutEffect, useRef } from 'react';

// Custom function to get week start from 1st of month
function getWeekStartFromDate(date: Date): Date {
  const monthStart = startOfMonth(date);
  const dayOfMonth = date.getDate();
  const weekNumber = Math.ceil(dayOfMonth / 7);
  const weekStart = new Date(monthStart);
  weekStart.setDate(monthStart.getDate() + (weekNumber - 1) * 7);
  return weekStart;
}
import {
  LayoutDashboard,
  ListOrdered,
  Settings,
  Plus,
  PieChart,
  Bell,
  X,
  CheckCircle2,
  ShieldCheck,
  Zap,
  AlertCircle,
  ShieldAlert,
} from 'lucide-react';
import {
  Transaction,
  Category,
  CategorizationRule,
  Budget,
  AppNotification,
  TransactionType,
  TransactionSource,
  AlertState
} from './types';
import { DB } from './services/db';
import { AndroidOS } from './services/androidSystem';
import { ensureNotificationPermission, sendSystemNotification } from './services/notificationService';
import { ingestTransaction, smsCandidate } from './services/transactionIngestion';
import { parseSms } from './services/smsParser';
import { parseHdfcEmail } from './services/hdfcEmailParser';
import { syncGmail, disconnectGmail, saveGmailCheckpoint } from './services/gmail';

// --- Views ---
import Dashboard from './views/Dashboard';
import TransactionList from './views/TransactionList';
import UncategorizedQueue from './views/UncategorizedQueue';
import Manage from './views/Manage';
import Analytics from './views/Analytics';

type ActiveView = 'dashboard' | 'transactions' | 'uncategorized' | 'manage' | 'analytics';
type ManageTab = 'budgets' | 'alerts' | 'app' | 'categories';
const requestSmsPermission = () => {
  const w = window as any;

  if (w.AndroidInterface && w.AndroidInterface.requestSmsPermission) {
    console.log('[UI] Requesting SMS permission from Android');
    w.AndroidInterface.requestSmsPermission();
  } else {
    console.warn('[UI] AndroidInterface.requestSmsPermission not available');
  }
};


const App: React.FC = () => {
  // --- Persistent State ---
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [rules, setRules] = useState<CategorizationRule[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [alertHistory, setAlertHistory] = useState<AlertState[]>(DB.getAlerts());
  const [smsPermission, setSmsPermission] = useState<boolean>(DB.getSmsPermission());
  const [includeSavings, setIncludeSavings] = useState<boolean>(DB.getIncludeSavings());

  // --- UI State ---
  const [activeView, setActiveView] = useState<ActiveView>('dashboard');
  const [manageTab, setManageTab] = useState<ManageTab>('budgets');
  const [privacyMode, setPrivacyMode] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(DB.getTheme());
  const [toast, setToast] = useState<{message: string, type: 'info' | 'success' | 'alert'} | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [gmailBusy, setGmailBusy] = useState(false);
  const [gmailMessage, setGmailMessage] = useState('');
  const toastTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // --- Modals State ---
  const [showManualModal, setShowManualModal] = useState(false);
  const [showPermissionDialog, setShowPermissionDialog] = useState(false);

  // --- Manual Entry State ---
  const [manualAmount, setManualAmount] = useState('');
  const [manualMerchant, setManualMerchant] = useState('');
  const [manualType, setManualType] = useState<TransactionType>('Debit');
  const [manualSource, setManualSource] = useState<TransactionSource>('Cash');
  const [manualCategoryId, setManualCategoryId] = useState<string | null>(null);

  // --- Initialization ---
  useEffect(() => {
    setTransactions(DB.getTransactions().map(tx => {
      if (!tx.rawSms || tx.reference) return tx;
      const parsed = parseSms(tx.rawSms, tx.timestamp);
      return parsed ? { ...tx, reference: parsed.reference, accountSuffix: parsed.accountSuffix, bank: parsed.bank, transactionDate: parsed.transactionDate } : tx;
    }));
    setCategories(DB.getCategories());
    setRules(DB.getRules());
    setBudgets(DB.getBudgets());
    setNotifications(DB.getNotifications());

    // Request notification permissions at startup
    ensureNotificationPermission();
  }, []);

  useEffect(() => {
    const native = (window as any).AndroidInterface;
    const refresh = () => {
      if (native && typeof native.hasSmsPermission === 'function') setSmsPermission(native.hasSmsPermission());
    };
    (window as any).onSmsPermissionResult = (granted: boolean) => setSmsPermission(granted);
    refresh();
    window.addEventListener('focus', refresh);
    return () => { window.removeEventListener('focus', refresh); delete (window as any).onSmsPermissionResult; };
  }, []);

  const checkBudgetAlerts = useCallback((newTx: Transaction, currentTxs: Transaction[]) => {
    if (newTx.type !== 'Debit' || !newTx.categoryId || newTx.isExcluded) return;

    if (newTx.categoryId === 'cat_savings' && !includeSavings) return;

    const budget = budgets.find(b => b.categoryId === newTx.categoryId);
    if (!budget) return;

    const cat = categories.find(c => c.id === newTx.categoryId);
    const catName = cat?.name || 'Category';

    const now = new Date();
    const weekStart = getWeekStartFromDate(now).getTime();
    const monthStart = startOfMonth(now).getTime();
    const weekId = format(now, "yyyy-'W'ww");
    const monthId = format(now, 'yyyy-MM');

    const checkPeriod = (period: 'week' | 'month', limit: number | undefined, startTime: number, periodId: string) => {
      if (!limit) return;

      const spent = currentTxs
          .filter(t =>
              t.categoryId === newTx.categoryId &&
              t.type === 'Debit' &&
              t.timestamp >= startTime &&
              !t.isExcluded
          )
          .reduce((sum, t) => sum + t.amount, 0) + newTx.amount;

      const thresholds: (80 | 100)[] = [80, 100];
      thresholds.forEach(threshold => {
        const thresholdLimit = limit * (threshold / 100);
        if (spent >= thresholdLimit) {
          const alertExists = alertHistory.some(a =>
              a.categoryId === newTx.categoryId &&
              a.period === period &&
              a.threshold === threshold &&
              a.periodId === periodId
          );

          if (!alertExists) {
            const newAlert: AlertState = { categoryId: newTx.categoryId!, period, threshold, periodId };
            const newNotif: AppNotification = {
              id: crypto.randomUUID(),
              title: threshold === 100 ? `${catName} Limit Exceeded!` : `${catName} Budget Warning`,
              message: threshold === 100
                  ? `You have spent ₹${spent.toLocaleString()} which exceeds your ${period}ly limit of ₹${limit.toLocaleString()}.`
                  : `You have reached 80% of your ${period}ly limit for ${catName}.`,
              timestamp: Date.now(),
              read: false
            };

            setNotifications(prev => [newNotif, ...prev]);
            setAlertHistory(prev => [...prev, newAlert]);

            // Fire system notification
            sendSystemNotification(newNotif.title, newNotif.message, true); // Force bypass throttle for critical budget alerts

            setToast({ message: newNotif.title, type: 'alert' });
            if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
            toastTimeoutRef.current = setTimeout(() => setToast(null), 4000);
          }
        }
      });
    };

    checkPeriod('week', budget.weeklyLimit, weekStart, weekId);
    checkPeriod('month', budget.monthlyLimit, monthStart, monthId);
  }, [budgets, categories, alertHistory, includeSavings]);

  // --- Android Real-Time Subscription ---
  useEffect(() => {
    const unsubscribe = AndroidOS.subscribeToSms((body, parsed, systemTimestamp) => {
      if (!smsPermission || !parsed) return;

      setTransactions(prev => {
        const result = ingestTransaction(prev, smsCandidate(body, parsed, systemTimestamp || Date.now()), rules);
        if (result.status !== 'added' || !result.transaction) return result.transactions;
        const newTx = result.transaction;
        const categoryId = newTx.categoryId;
        if (import.meta.env.DEV) {
          console.log(`[App] Created realtime transaction: timestamp=${newTx.timestamp} (${new Date(newTx.timestamp).toISOString()}) merchant=${parsed.merchant}`);
        }

        checkBudgetAlerts(newTx, prev);

        // System notification for new transaction detection
        sendSystemNotification(
            'New Transaction Detected',
            `₹${parsed.amount} at ${parsed.merchant}`
        );

        setToast({
          message: categoryId ? `Auto-Categorized: ₹${parsed.amount} @ ${parsed.merchant}` : `New SMS: ₹${parsed.amount}`,
          type: categoryId ? 'success' : 'info'
        });
        if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
        toastTimeoutRef.current = setTimeout(() => setToast(null), 3500);

        return result.transactions;
      });
    });

    return () => unsubscribe();
  }, [smsPermission, rules, checkBudgetAlerts]);

  const handleScanDeviceInbox = async (days: number = 30, manageScanning = true) => {
    if (!smsPermission) {
      setShowPermissionDialog(true);
      return;
    }

    if (manageScanning) setIsScanning(true);
    const scanBoundary = subDays(new Date(), days).getTime();

    try {
      const discovered = await AndroidOS.queryInbox(scanBoundary);

      setTransactions(prev => {
        let totalProcessed = 0;
        let newlyAdded = 0;
        let combined = prev;

        discovered.forEach(({ body, parsed, timestamp }) => {
          totalProcessed++;

          const result = ingestTransaction(combined, smsCandidate(body, parsed, timestamp), rules);
          combined = result.transactions;
          if (result.status === 'added') newlyAdded++;
        });

        combined = [...combined].sort((a, b) => b.timestamp - a.timestamp);

        setToast({
          message: `Read ${totalProcessed} msgs. Added ${newlyAdded} new transactions.`,
          type: newlyAdded > 0 ? 'success' : 'info'
        });
        if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
        toastTimeoutRef.current = setTimeout(() => setToast(null), 5000);

        return combined;
      });
    } finally {
      if (manageScanning) setIsScanning(false);
    }
  };

  const handleGmailSync = async () => {
    if (gmailBusy) return 'Gmail sync is already running.';
    setGmailBusy(true);
    setGmailMessage('Connecting and scanning Gmail…');
    try {
      const syncResult = await syncGmail(transactions);
      const messages = syncResult.messages || [];
      const candidates = messages.map(m => parseHdfcEmail(m.body, m.id, m.receivedAt)).filter((c): c is NonNullable<typeof c> => c !== null);
      setTransactions(prev => {
        let updated = prev;
        let added = 0, linked = 0, conflicts = 0;
        for (const candidate of candidates) {
          const result = ingestTransaction(updated, candidate, rules);
          updated = result.transactions;
          if (result.status === 'added') added++;
          if (result.status === 'linked') linked++;
          if (result.status === 'conflict') conflicts++;
        }
        const sorted = [...updated].sort((a, b) => b.timestamp - a.timestamp);
        // Persist transactions before advancing the checkpoint so an interrupted sync can be retried safely.
        DB.saveTransactions(sorted);
        if (syncResult.account && syncResult.startedAt) saveGmailCheckpoint(syncResult.account, syncResult.startedAt);
        setGmailMessage(`Added ${added}, linked ${linked}, ${conflicts} conflicting. ${messages.length - candidates.length} unrecognized.`);
        return sorted;
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gmail sync failed.';
      setGmailMessage(message);
      return message;
    }
    finally { setGmailBusy(false); }
  };

  const handleHomeSync = async () => {
    setIsScanning(true);
    try {
      await handleScanDeviceInbox(30, false);
      const error = await handleGmailSync();
      if (error) {
        setToast({ message: `Gmail: ${error}`, type: 'alert' });
        if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
        toastTimeoutRef.current = setTimeout(() => setToast(null), 5000);
      }
    } finally {
      setIsScanning(false);
    }
  };

  const handleGmailDisconnect = async () => {
    setGmailBusy(true);
    try { await disconnectGmail(); setGmailMessage('Gmail access disconnected. Imported transactions remain.'); }
    catch (error) { setGmailMessage(error instanceof Error ? error.message : 'Could not disconnect Gmail.'); }
    finally { setGmailBusy(false); }
  };

  useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    DB.saveTheme(theme);
  }, [theme]);

  // Persistent Storage Sync - Batched with debounce
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      DB.saveTransactions(transactions);
      DB.saveCategories(categories);
      DB.saveRules(rules);
      DB.saveBudgets(budgets);
      DB.saveNotifications(notifications);
      DB.saveSmsPermission(smsPermission);
      DB.saveAlerts(alertHistory);
      DB.saveIncludeSavings(includeSavings);
    }, 500); // 500ms debounce

    return () => clearTimeout(timeoutId);
  }, [transactions, categories, rules, budgets, notifications, smsPermission, alertHistory, includeSavings]);

  // Cleanup toast timeout on unmount
  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) {
        clearTimeout(toastTimeoutRef.current);
      }
    };
  }, []);

  const handleToggleMoveToNextMonth = (txId: string) => {
    setTransactions(prev => {
      const updated = prev.map(t => {
        if (t.id === txId && t.type === 'Credit') {
          const newState = !t.movedToNextMonth;
          if (import.meta.env.DEV) {
            console.log(`[App] Toggle move to next month for ${t.merchant} ₹${t.amount}: ${t.movedToNextMonth} → ${newState}`);
          }
          return { ...t, movedToNextMonth: newState };
        }
        return t;
      });
      return updated;
    });
  };

  const handleUpdateCategory = (txId: string, categoryId: string, remember: boolean) => {
    const tx = transactions.find(t => t.id === txId);
    if (!tx) return;

    setTransactions(prev => {
      const updated = prev.map(t => {
        const isTarget = t.id === txId;
        const isSameMerchantUncategorized = t.merchant.toLowerCase() === tx.merchant.toLowerCase() && !t.categoryId;

        if (isTarget || isSameMerchantUncategorized) {
          return { ...t, categoryId, isSeen: true };
        }
        return t;
      });

      const updatedTx = updated.find(t => t.id === txId);
      if (updatedTx) checkBudgetAlerts(updatedTx, prev.filter(t => t.id !== txId));
      return updated;
    });

    if (remember) {
      setRules(prev => {
        const filtered = prev.filter(r => r.merchantName.toLowerCase() !== tx.merchant.toLowerCase());
        return [...filtered, { merchantName: tx.merchant, categoryId }];
      });
    }
  };

  const handleUpdateTransactionName = (txId: string, customName: string) => {
    setTransactions(prev => {
      const updated = prev.map(t => {
        if (t.id === txId) {
          return { ...t, customName };
        }
        return t;
      });
      return updated;
    });
  };

  const handleMarkAllSeen = () => {
    setTransactions(prev => prev.map(t => ({ ...t, isSeen: true })));
    setToast({ message: "All marked as viewed", type: "success" });
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => setToast(null), 1500);
  };

  const toggleExcludeTransaction = (id: string) => {
    setTransactions(prev => prev.map(t => t.id === id ? { ...t, isExcluded: !t.isExcluded, isSeen: true } : t));
    setToast({ message: "Transaction exclusion updated", type: "info" });
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => setToast(null), 2000);
  };

  const handleDeleteTransaction = (id: string) => {
    setTransactions(prev => prev.filter(t => t.id !== id));
    setToast({ message: "Transaction deleted", type: "info" });
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => setToast(null), 2000);
  };

  const handleManualSubmit = () => {
    const amountNum = parseFloat(manualAmount);
    if (isNaN(amountNum) || !manualMerchant) {
      setToast({ message: 'Missing amount or merchant', type: 'alert' });
      return;
    }

    const newTx: Transaction = {
      id: crypto.randomUUID(),
      amount: amountNum,
      merchant: manualMerchant,
      timestamp: Date.now(),
      source: manualSource,
      type: manualType,
      categoryId: manualCategoryId,
      isExcluded: false,
      isSeen: true
    };

    checkBudgetAlerts(newTx, transactions);
    setTransactions(prev => [newTx, ...prev].sort((a, b) => b.timestamp - a.timestamp));
    setShowManualModal(false);
    setManualAmount('');
    setManualMerchant('');
    setManualCategoryId(null);
    setToast({ message: 'Transaction Logged', type: 'success' });
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => setToast(null), 2000);
  };

  const unreadNotifs = notifications.filter(n => !n.read).length;
  const unseenTxCount = transactions.filter(t => t.isSeen === false).length;

  return (
      <div className="flex flex-col h-screen max-w-md mx-auto bg-slate-50 dark:bg-slate-950 relative border-x border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden transition-colors duration-300 font-sans">
        <header className="px-4 py-3 bg-slate-50/80 dark:bg-slate-950/80 backdrop-blur-md sticky top-0 z-30 flex flex-col border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-blue-600 rounded flex items-center justify-center text-white text-[10px] font-black">F</div>
              <span className="text-[10px] font-black tracking-widest text-slate-400 uppercase">FinTrack Native</span>
            </div>
            <div className="flex items-center gap-2">
              {smsPermission && (
                  <div className="flex items-center gap-1 text-[9px] text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-900/20 px-2 py-0.5 rounded-full border border-emerald-100 dark:border-emerald-800">
                    <Zap size={10} /> SYSTEM ACTIVE
                  </div>
              )}
              <ShieldCheck size={14} className={smsPermission ? "text-blue-500" : "text-slate-300"} />
            </div>
          </div>
          <div className="flex items-center justify-between mt-2">
            <h1 className="font-bold text-xl text-slate-800 dark:text-slate-100 capitalize">
              {activeView === 'manage' ? 'Settings' : activeView}
            </h1>
            <button
                onClick={() => {
                  setActiveView('manage');
                  setManageTab('alerts');
                }}
                className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 relative"
            >
              <Bell size={20} />
              {unreadNotifs > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-red-500 rounded-full border-2 border-white dark:border-slate-950 text-[8px] font-black text-white flex items-center justify-center">
                {unreadNotifs}
              </span>
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto pb-24 scroll-smooth">
          {activeView === 'dashboard' && <Dashboard transactions={transactions} categories={categories} budgets={budgets} onScanInbox={handleHomeSync} isScanning={isScanning} onManualEntry={() => setShowManualModal(true)} uncategorizedCount={transactions.filter(t => !t.categoryId && t.timestamp >= startOfMonth(new Date()).getTime()).length} onViewUncategorized={() => setActiveView('uncategorized')} privacyMode={privacyMode} smsPermission={smsPermission} includeSavings={includeSavings} />}
          {activeView === 'transactions' && <TransactionList transactions={transactions} categories={categories} onUpdateCategory={handleUpdateCategory} privacyMode={privacyMode} onToggleExclude={toggleExcludeTransaction} onDeleteTransaction={handleDeleteTransaction} includeSavings={includeSavings} onMarkAllSeen={handleMarkAllSeen} onToggleMoveToNextMonth={handleToggleMoveToNextMonth} onUpdateTransactionName={handleUpdateTransactionName} />}
          {activeView === 'uncategorized' && <UncategorizedQueue transactions={transactions.filter(t => !t.categoryId)} categories={categories} onCategorize={handleUpdateCategory} />}
          {activeView === 'manage' && (
              <Manage
                  categories={categories}
                  budgets={budgets}
                  onUpdateBudgets={setBudgets}
                  onAddCategory={(cat) => setCategories(prev => [...prev, cat])}
                  onDeleteCategory={(id) => setCategories(prev => prev.filter(c => c.id !== id))}
                  rules={rules}
                  onDeleteRule={(m) => setRules(prev => prev.filter(r => r.merchantName !== m))}
                  privacyMode={privacyMode}
                  onTogglePrivacy={() => setPrivacyMode(!privacyMode)}
                  theme={theme}
                  onToggleTheme={() => setTheme(prev => prev === 'light' ? 'dark' : 'light')}
                  smsPermission={smsPermission}
                  onToggleSmsPermission={() => {
                    if (!smsPermission) setShowPermissionDialog(true);
                    else setToast({ message: 'To revoke SMS access, use Android app permissions.', type: 'info' });
                  }}
                  notifications={notifications}
                  onMarkRead={(id) => setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n))}
                  onDeepScan={() => handleScanDeviceInbox(90)}
                  onGmailSync={handleGmailSync}
                  onGmailDisconnect={handleGmailDisconnect}
                  gmailBusy={gmailBusy}
                  gmailMessage={gmailMessage}
                  includeSavings={includeSavings}
                  onToggleIncludeSavings={() => setIncludeSavings(!includeSavings)}
                  activeTab={manageTab}
                  onTabChange={setManageTab}
                  transactions={transactions}
              />
          )}
          {activeView === 'analytics' && <Analytics transactions={transactions} categories={categories} privacyMode={privacyMode} includeSavings={includeSavings} />}
        </main>

        {/* Android System UI Toast */}
        {toast && (
            <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[200] w-[90%] max-w-[320px] animate-in fade-in slide-in-from-bottom-4 duration-300">
              <div className="bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-5 py-3 rounded-2xl shadow-xl flex items-center gap-3 border border-white/10 dark:border-black/10">
                {toast.type === 'alert' ? <AlertCircle size={18} className="text-red-400 shrink-0" /> : <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />}
                <span className="text-xs font-bold leading-tight">{toast.message}</span>
              </div>
            </div>
        )}

        {/* Manual Entry Modal */}
        {showManualModal && (
            <div className="fixed inset-0 z-[150] bg-black/60 backdrop-blur-sm flex items-end justify-center">
              <div className="bg-white dark:bg-slate-900 w-full max-md rounded-t-[3rem] p-8 shadow-2xl animate-in slide-in-from-bottom duration-300">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-bold dark:text-slate-100">Add Expense</h2>
                  <button onClick={() => setShowManualModal(false)} className="p-2 bg-slate-100 dark:bg-slate-800 rounded-full dark:text-slate-300">
                    <X size={20}/>
                  </button>
                </div>

                <div className="space-y-4">
                  <div className="flex gap-2">
                    <button
                        onClick={() => setManualType('Debit')}
                        className={`flex-1 py-3 rounded-2xl font-bold text-sm transition-all ${manualType === 'Debit' ? 'bg-red-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}
                    >
                      Expense
                    </button>
                    <button
                        onClick={() => setManualType('Credit')}
                        className={`flex-1 py-3 rounded-2xl font-bold text-sm transition-all ${manualType === 'Credit' ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}
                    >
                      Income
                    </button>
                  </div>

                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase mb-2 ml-1">Amount (₹)</label>
                    <input
                        type="number"
                        value={manualAmount}
                        onChange={(e) => setManualAmount(e.target.value)}
                        placeholder="0.00"
                        className="w-full p-4 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-2xl text-2xl font-black outline-none focus:border-blue-500 dark:text-slate-100"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase mb-2 ml-1">Merchant / Description</label>
                    <input
                        type="text"
                        value={manualMerchant}
                        onChange={(e) => setManualMerchant(e.target.value)}
                        placeholder="e.g. Coffee"
                        className="w-full p-4 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-2xl text-sm font-bold outline-none focus:border-blue-500 dark:text-slate-100"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase mb-2 ml-1">Category</label>
                    <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                      {categories.map(c => (
                          <button
                              key={c.id}
                              onClick={() => setManualCategoryId(c.id)}
                              className={`flex flex-col items-center gap-1.5 p-3 rounded-2xl min-w-[70px] border-2 transition-all ${manualCategoryId === c.id ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-500' : 'bg-slate-50 dark:bg-slate-800 border-transparent'}`}
                          >
                            <span className="text-xl">{c.icon}</span>
                            <span className="text-[9px] font-bold text-slate-500 uppercase">{c.name}</span>
                          </button>
                      ))}
                    </div>
                  </div>

                  <button
                      onClick={handleManualSubmit}
                      className="w-full py-5 bg-blue-600 text-white rounded-3xl font-black text-sm uppercase tracking-widest shadow-xl shadow-blue-500/20 active:scale-95 transition-all mt-4"
                  >
                    Save
                  </button>
                </div>
              </div>
            </div>
        )}

        {/* Permission Dialog */}
        {showPermissionDialog && (
            <div className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-sm flex items-center justify-center p-6">
              <div className="bg-white dark:bg-slate-900 w-full max-sm rounded-[2.5rem] p-8 shadow-2xl flex flex-col items-center text-center">
                <div className="w-20 h-20 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-[2rem] flex items-center justify-center mb-6">
                  <ShieldAlert size={40} />
                </div>
                <h3 className="text-2xl font-black text-slate-900 dark:text-slate-100 mb-3">System Permissions</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-8 leading-relaxed">
                  To detect bank transactions, FinTrack requires native access to your SMS inbox. Your financial data is parsed locally and never leaves this hardware.
                </p>
                <div className="flex flex-col w-full gap-3">
                  <button
                      onClick={() => {
                        requestSmsPermission();
                        setShowPermissionDialog(false);
                      }}
                      className="w-full py-4 bg-blue-600 text-white rounded-2xl font-bold shadow-lg shadow-blue-500/20 active:scale-95 transition-all"
                  >
                    Enable Access
                  </button>
                  <button
                      onClick={() => setShowPermissionDialog(false)}
                      className="w-full py-4 text-slate-500 dark:text-slate-400 font-bold active:scale-95 transition-all"
                  >
                    Deny
                  </button>
                </div>
              </div>
            </div>
        )}

        <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-100 dark:border-slate-800 py-3 px-6 flex justify-between items-center z-40">
          <NavButton active={activeView === 'dashboard'} onClick={() => setActiveView('dashboard')} icon={<LayoutDashboard size={20}/>} label="Home" />
          <NavButton
              active={activeView === 'transactions'}
              onClick={() => setActiveView('transactions')}
              icon={<ListOrdered size={20}/>}
              label="History"
              badge={unseenTxCount > 0}
          />
          <div className="relative -mt-10">
            <button
                onClick={() => setShowManualModal(true)}
                className="w-14 h-14 bg-blue-600 text-white rounded-2xl shadow-xl flex items-center justify-center ring-4 ring-white dark:ring-slate-950"
            >
              <Plus size={28} />
            </button>
          </div>
          <NavButton active={activeView === 'analytics'} onClick={() => setActiveView('analytics')} icon={<PieChart size={20}/>} label="Stats" />
          <NavButton active={activeView === 'manage'} onClick={() => setActiveView('manage')} icon={<Settings size={20}/>} label="Manage" />
        </nav>
      </div>
  );
};

const NavButton = ({ active, onClick, icon, label, badge }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string, badge?: boolean }) => (
    <button onClick={onClick} className={`flex flex-col items-center gap-1 transition-colors relative ${active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-600'}`}>
      {icon}
      <span className="text-[9px] font-black uppercase tracking-widest">{label}</span>
      {badge && <span className="absolute top-0 right-1/2 translate-x-3 w-2 h-2 bg-blue-500 rounded-full border border-white dark:border-slate-950"></span>}
    </button>
);

export default App;
