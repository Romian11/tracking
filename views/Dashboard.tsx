
import React, { useMemo, useState, useEffect } from 'react';
import { Transaction, Category, Budget } from '../types';
import { MaterialCard } from '../components/MaterialCard';
import { BudgetProgressBar } from '../components/BudgetProgressBar';
import {startOfMonth} from 'date-fns/startOfMonth';
import {format} from 'date-fns/format';
import { TrendingDown, TrendingUp, ChevronRight, Loader2, Database, Tag, AlertTriangle, CheckCircle2, Calendar, BarChart3, X, ChevronDown } from 'lucide-react';

// Custom function to get week start from 1st of month
function getWeekStartFromDate(date: Date): Date {
  const monthStart = startOfMonth(date);
  const dayOfMonth = date.getDate();
  const weekNumber = Math.ceil(dayOfMonth / 7);
  const weekStart = new Date(monthStart);
  weekStart.setDate(monthStart.getDate() + (weekNumber - 1) * 7);
  return weekStart;
}

interface DashboardProps {
  transactions: Transaction[];
  categories: Category[];
  budgets: Budget[];
  onScanInbox: () => void;
  isScanning: boolean;
  onManualEntry: () => void;
  uncategorizedCount: number;
  onViewUncategorized: () => void;
  privacyMode: boolean;
  smsPermission: boolean;
  includeSavings: boolean;
}

const Dashboard: React.FC<DashboardProps> = ({
                                               transactions, categories, budgets, onScanInbox, isScanning, onManualEntry, uncategorizedCount, onViewUncategorized, privacyMode, smsPermission, includeSavings
                                             }) => {
  const [budgetTab, setBudgetTab] = useState<'weekly' | 'monthly'>('weekly');
  const [selectedCategories, setSelectedCategories] = useState<string[]>(() => {
    const saved = localStorage.getItem('selectedCategories');
    if (saved) {
      return JSON.parse(saved);
    }
    // Default to all categories if no saved selection
    return categories.map(c => c.id);
  });
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [showTransactionSheet, setShowTransactionSheet] = useState(false);
  const [transactionPeriod, setTransactionPeriod] = useState<'monthly' | 'weekly'>('monthly');

  useEffect(() => {
    localStorage.setItem('selectedCategories', JSON.stringify(selectedCategories));
  }, [selectedCategories]);

  // Sync selected categories with all categories when categories change
  // This ensures new categories are included if user hasn't made a manual selection
  useEffect(() => {
    const saved = localStorage.getItem('selectedCategories');
    if (!saved) {
      // No saved selection, default to all categories
      setSelectedCategories(categories.map(c => c.id));
    }
  }, [categories]);

  const monthStart = startOfMonth(new Date());
  const weekStart = getWeekStartFromDate(new Date());

  const monthlyTxs = useMemo(() => transactions.filter(t => t.timestamp >= monthStart.getTime()), [transactions, monthStart]);
  const weeklyTxs = useMemo(() => transactions.filter(t => t.timestamp >= weekStart.getTime()), [transactions, weekStart]);

  const stats = useMemo(() => {
    const monthTxs = transactions.filter(t => t.timestamp >= monthStart.getTime());
    const currentMonth = monthStart.toLocaleDateString();
    
    console.log(`[Dashboard] Calculating for ${currentMonth}`);
    console.log(`[Dashboard] Total transactions: ${transactions.length}`);
    console.log(`[Dashboard] Month transactions: ${monthTxs.length}`);
    
    const movedTransactions = transactions.filter(t => 
      t.type === 'Credit' && 
      t.movedToNextMonth && 
      !t.isExcluded
    );
    console.log(`[Dashboard] Moved transactions found: ${movedTransactions.length}`);
    
    const calc = (txs: Transaction[], type: 'Debit' | 'Credit') => {
      return txs
          .filter(t => {
            if (t.type !== type) return false;
            if (t.isExcluded) return false;

            if (type === 'Debit') {
              if (t.categoryId === 'cat_savings' && !includeSavings) return false;
              if (t.categoryId === 'cat_self') return false;
            }

            return true;
          })
          .reduce((s, t) => s + t.amount, 0);
    };

    // Calculate income including transactions moved to this month
    // Exclude moved transactions from base income calculation
    const currentMonthTxs = monthlyTxs.filter(t => !t.movedToNextMonth);
    const baseIncome = calc(currentMonthTxs, 'Credit');
    const movedIncome = movedTransactions
      .reduce((sum, t) => {
        const txDate = new Date(t.timestamp);
        console.log(`[Dashboard] Transaction ${t.merchant} ₹${t.amount} timestamp=${t.timestamp} date=${txDate.toLocaleDateString()}`);
        const txMonth = new Date(txDate.getFullYear(), txDate.getMonth(), 1);
        const nextMonth = new Date(txMonth.getFullYear(), txMonth.getMonth() + 1, 1);
        const matches = nextMonth.getTime() === monthStart.getTime();
        console.log(`[Dashboard] Moved transaction: ${t.merchant} ₹${t.amount} from ${txMonth.toLocaleDateString()} → ${nextMonth.toLocaleDateString()} matches current=${matches} (current month: ${monthStart.toLocaleDateString()})`);
        return matches ? sum + t.amount : sum;
      }, 0);

    const income = baseIncome + movedIncome;
    const expense = calc(monthlyTxs, 'Debit');
    console.log(`[Dashboard] Final calculation - Base income: ₹${baseIncome}, Moved income: ₹${movedIncome}, Total income: ₹${income}, Expenses: ₹${expense}`);
    return {
      income: income,
      expense: expense,
    };
  }, [monthlyTxs, includeSavings, transactions, monthStart]);

  const spendingAverages = useMemo(() => {
    const now = new Date();
    const daysElapsed = now.getDate();
    const weeksElapsed = Math.ceil(daysElapsed / 7);
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    
    const filteredExpense = selectedCategories.length > 0
      ? monthlyTxs
          .filter(t => {
            if (t.type !== 'Debit') return false;
            if (t.isExcluded) return false;
            if (t.categoryId === 'cat_savings' && !includeSavings) return false;
            if (t.categoryId === 'cat_self') return false;
            return selectedCategories.includes(t.categoryId || '');
          })
          .reduce((s, t) => s + t.amount, 0)
      : 0;
    
    const dailyAverage = filteredExpense / daysElapsed;
    const weeklyAverage = filteredExpense / weeksElapsed;
    const projectedMonthly = dailyAverage * daysInMonth;

    return {
      dailyAverage,
      weeklyAverage,
      projectedMonthly,
      daysElapsed,
      weeksElapsed,
      filteredExpense
    };
  }, [monthlyTxs, selectedCategories, includeSavings]);

  const displayedBudgets = useMemo(() => {
    const periodTxs = budgetTab === 'weekly' ? weeklyTxs : monthlyTxs;
    return budgets.map(b => {
      const cat = categories.find(c => c.id === b.categoryId);
      const spent = periodTxs
          .filter(t => t.categoryId === b.categoryId && t.type === 'Debit' && !t.isExcluded)
          .reduce((s, t) => s + t.amount, 0);
      const limit = budgetTab === 'weekly' ? b.weeklyLimit : b.monthlyLimit;
      return { ...b, cat, spent, currentLimit: limit };
    }).filter(b => b.cat && b.currentLimit);
  }, [budgets, categories, weeklyTxs, monthlyTxs, budgetTab]);

  const mask = (val: number) => privacyMode ? '₹****' : `₹${val.toLocaleString('en-IN')}`;
  const maskInt = (val: number) => privacyMode ? '₹****' : `₹${Math.round(val).toLocaleString('en-IN')}`;

  const toggleCategory = (categoryId: string) => {
    setSelectedCategories(prev => 
      prev.includes(categoryId) 
        ? prev.filter(id => id !== categoryId)
        : [...prev, categoryId]
    );
  };

  const clearCategories = () => {
    setSelectedCategories([]);
  };

  const filteredTransactions = useMemo(() => {
    const periodTxs = transactionPeriod === 'monthly' ? monthlyTxs : weeklyTxs;
    return periodTxs
      .filter(t => {
        if (t.type !== 'Debit') return false;
        if (t.isExcluded) return false;
        if (t.categoryId === 'cat_savings' && !includeSavings) return false;
        if (t.categoryId === 'cat_self') return false;
        return selectedCategories.includes(t.categoryId || '');
      })
      .sort((a, b) => b.timestamp - a.timestamp);
  }, [monthlyTxs, weeklyTxs, selectedCategories, includeSavings, transactionPeriod]);

  return (
      <div className="p-4 space-y-6">
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-red-600 rounded-3xl text-white p-5 shadow-lg relative overflow-hidden">
            <TrendingDown className="absolute top-2 right-2 text-white/20" size={40} />
            <p className="text-white/80 text-[10px] font-black uppercase tracking-widest mb-1">Spend (Month)</p>
            <h2 className="text-xl font-black">{mask(stats.expense)}</h2>
          </div>

          <div className="bg-emerald-600 rounded-3xl text-white p-5 shadow-lg relative overflow-hidden">
            <TrendingUp className="absolute top-2 right-2 text-white/20" size={40} />
            <p className="text-white/80 text-[10px] font-black uppercase tracking-widest mb-1">Income (Month)</p>
            <h2 className="text-xl font-black">{mask(stats.income)}</h2>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h3 className="font-black text-slate-800 dark:text-slate-200 text-[10px] tracking-[0.2em] uppercase">Spending Averages</h3>
            <button
              onClick={() => setShowCategoryDropdown(!showCategoryDropdown)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-lg text-[10px] font-black uppercase tracking-wider border border-blue-200 dark:border-blue-800"
            >
              <Tag size={12} />
              {selectedCategories.length > 0 ? `${selectedCategories.length} Selected` : 'Filter Categories'}
              <ChevronDown size={12} className={`transition-transform ${showCategoryDropdown ? 'rotate-180' : ''}`} />
            </button>
          </div>

          {showCategoryDropdown && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Select Categories</p>
                {selectedCategories.length > 0 && (
                  <button
                    onClick={clearCategories}
                    className="text-[10px] font-black text-red-600 dark:text-red-400 uppercase tracking-wider hover:underline"
                  >
                    Clear All
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {categories.map(cat => (
                  <button
                    key={cat.id}
                    onClick={() => toggleCategory(cat.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all ${
                      selectedCategories.includes(cat.id)
                        ? 'bg-blue-600 text-white shadow-md'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <span>{cat.icon}</span>
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-3 gap-2">
            <MaterialCard className="bg-blue-50 dark:bg-blue-900/10 border-blue-100 dark:border-blue-900/30 p-4 cursor-pointer" onClick={() => { setTransactionPeriod('monthly'); setShowTransactionSheet(true); }}>
              <div className="flex items-center gap-2 mb-2">
                <Calendar size={16} className="text-blue-500" />
                <p className="text-[9px] font-black text-blue-600 dark:text-blue-400 uppercase tracking-wider">Daily Avg</p>
              </div>
              <p className="text-sm font-black text-slate-800 dark:text-slate-200">{maskInt(spendingAverages.dailyAverage)}</p>
              <p className="text-[9px] text-slate-500">{spendingAverages.daysElapsed} days</p>
            </MaterialCard>

            <MaterialCard className="bg-purple-50 dark:bg-purple-900/10 border-purple-100 dark:border-purple-900/30 p-4 cursor-pointer" onClick={() => { setTransactionPeriod('weekly'); setShowTransactionSheet(true); }}>
              <div className="flex items-center gap-2 mb-2">
                <BarChart3 size={16} className="text-purple-500" />
                <p className="text-[9px] font-black text-purple-600 dark:text-purple-400 uppercase tracking-wider">Weekly Avg</p>
              </div>
              <p className="text-sm font-black text-slate-800 dark:text-slate-200">{maskInt(spendingAverages.weeklyAverage)}</p>
              <p className="text-[9px] text-slate-500">{spendingAverages.weeksElapsed} weeks</p>
            </MaterialCard>

            <MaterialCard className="bg-amber-50 dark:bg-amber-900/10 border-amber-100 dark:border-amber-900/30 p-4 cursor-pointer" onClick={() => { setTransactionPeriod('monthly'); setShowTransactionSheet(true); }}>
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp size={16} className="text-amber-500" />
                <p className="text-[9px] font-black text-amber-600 dark:text-amber-400 uppercase tracking-wider">Projected</p>
              </div>
              <p className="text-sm font-black text-slate-800 dark:text-slate-200">{maskInt(spendingAverages.projectedMonthly)}</p>
              <p className="text-[9px] text-slate-500">Month-end</p>
            </MaterialCard>
          </div>
        </div>

        <div className="space-y-3">
          {uncategorizedCount > 0 && (
              <MaterialCard
                  onClick={onViewUncategorized}
                  className="bg-amber-50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-900/30 flex items-center justify-between p-5 cursor-pointer animate-in fade-in slide-in-from-top-4 duration-500"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-amber-100 dark:bg-amber-900/50 text-amber-600 dark:text-amber-400 rounded-2xl flex items-center justify-center shadow-inner">
                    <Tag size={24} />
                  </div>
                  <div>
                    <p className="font-black text-amber-900 dark:text-amber-200 text-sm">Action Required</p>
                    <p className="text-amber-700 dark:text-amber-400 text-[10px] font-bold uppercase tracking-tight">
                      {uncategorizedCount} Uncategorized Transaction{uncategorizedCount > 1 ? 's' : ''}
                    </p>
                  </div>
                </div>
                <ChevronRight className="text-amber-400" size={20} />
              </MaterialCard>
          )}

          <div className="grid grid-cols-2 gap-3">
            <button
                onClick={onScanInbox}
                disabled={isScanning}
                className="flex flex-col items-center gap-2 p-5 bg-blue-600 text-white rounded-3xl shadow-lg active:scale-95 transition-all disabled:opacity-50"
            >
              {isScanning ? <Loader2 size={24} className="animate-spin" /> : <Database size={24} />}
              <span className="text-[10px] uppercase tracking-widest font-black text-center leading-tight">Sync Inbox</span>
            </button>

            <button
                onClick={onManualEntry}
                className="flex flex-col items-center gap-2 p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-3xl shadow-sm active:scale-95 transition-all"
            >
              <div className="w-6 h-6 bg-slate-100 dark:bg-slate-800 rounded-lg flex items-center justify-center mb-1">
                <TrendingDown size={14} className="text-slate-500" />
              </div>
              <span className="text-[10px] uppercase tracking-widest font-black text-center leading-tight">Log Manual Entry</span>
            </button>
          </div>
        </div>

        <section className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <h3 className="font-black text-slate-800 dark:text-slate-200 text-[10px] tracking-[0.2em] uppercase">Expense Thresholds</h3>
            <div className="flex bg-slate-200/50 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
              <button
                  onClick={() => setBudgetTab('weekly')}
                  className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition-all ${budgetTab === 'weekly' ? 'bg-white dark:bg-slate-700 text-blue-600 shadow-sm' : 'text-slate-500'}`}
              >
                Weekly
              </button>
              <button
                  onClick={() => setBudgetTab('monthly')}
                  className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition-all ${budgetTab === 'monthly' ? 'bg-white dark:bg-slate-700 text-blue-600 shadow-sm' : 'text-slate-500'}`}
              >
                Monthly
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {displayedBudgets.length > 0 ? displayedBudgets.map(b => {
              const isExceeded = b.spent > (b.currentLimit || 0);
              const isGoalCategory = b.categoryId === 'cat_savings' || b.categoryId === 'cat_finance';

              let cardStyle = 'border-none shadow-md';
              if (isExceeded) {
                if (isGoalCategory) {
                  cardStyle = 'border-2 border-emerald-500 dark:border-emerald-600 bg-emerald-50/50 dark:bg-emerald-900/10 shadow-emerald-500/10';
                } else {
                  cardStyle = 'border-2 border-red-500 dark:border-red-600 bg-red-50/50 dark:bg-red-900/10 shadow-red-500/10';
                }
              }

              return (
                  <MaterialCard
                      key={b.categoryId}
                      className={`space-y-3 shadow-md transition-all duration-300 ${cardStyle}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-2xl">{b.cat?.icon}</span>
                        <span className={`font-bold ${isExceeded ? (isGoalCategory ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400') : 'text-slate-700 dark:text-slate-200'}`}>
                      {b.cat?.name}
                    </span>
                      </div>
                      {isExceeded && (
                          <div className={`flex items-center gap-1.5 px-2.5 py-1 ${isGoalCategory ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400' : 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400'} rounded-full text-[10px] font-black uppercase tracking-widest animate-pulse`}>
                            {isGoalCategory ? <CheckCircle2 size={12} /> : <AlertTriangle size={12} />}
                            {isGoalCategory ? 'Goal Reached' : 'Exceeded'}
                          </div>
                      )}
                    </div>
                    <BudgetProgressBar
                        current={b.spent}
                        limit={b.currentLimit || 0}
                        label={privacyMode ? 'Threshold' : `${budgetTab} usage`}
                        color={b.cat?.color || '#3b82f6'}
                        isGoal={isGoalCategory}
                    />
                  </MaterialCard>
              );
            }) : (
                <div className="text-center py-10 bg-slate-100/50 dark:bg-slate-900/30 rounded-3xl text-slate-400 text-[10px] font-bold uppercase tracking-widest border-2 border-dashed border-slate-200 dark:border-slate-800">
                  No active {budgetTab} limits
                </div>
            )}
          </div>
        </section>

        {/* Transaction Bottom Sheet */}
        {showTransactionSheet && (
          <div className="fixed inset-0 z-[150] bg-black/60 backdrop-blur-sm flex items-end justify-center" onClick={() => setShowTransactionSheet(false)}>
            <div className="bg-white dark:bg-slate-900 w-full max-md rounded-t-[2rem] p-6 shadow-2xl animate-in slide-in-from-bottom duration-300 max-h-[80vh] overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-bold dark:text-slate-100">
                  {transactionPeriod === 'monthly' ? 'Monthly Transactions' : 'Weekly Transactions'}
                </h2>
                <button onClick={() => setShowTransactionSheet(false)} className="p-2 bg-slate-100 dark:bg-slate-800 rounded-full dark:text-slate-300">
                  <X size={20}/>
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto space-y-2">
                {filteredTransactions.length > 0 ? (
                  filteredTransactions.map(tx => {
                    const category = categories.find(c => c.id === tx.categoryId);
                    return (
                      <div key={tx.id} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
                        <div className="flex items-center gap-3">
                          <span className="text-xl">{category?.icon || '💳'}</span>
                          <div>
                            <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{tx.customName || tx.merchant}</p>
                            <p className="text-[10px] text-slate-500">{format(new Date(tx.timestamp), 'MMM dd, yyyy')}</p>
                          </div>
                        </div>
                        <p className="text-sm font-black text-slate-800 dark:text-slate-200">₹{tx.amount.toLocaleString('en-IN')}</p>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-10 text-slate-400 text-sm">
                    No transactions found for selected categories
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
  );
};

export default Dashboard;
